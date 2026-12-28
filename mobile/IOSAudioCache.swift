import Foundation
import AVFAudio

/// An in-process queue. The media element can start streaming immediately.
/// Only complete, decodable files are ever returned to the WebView. No URL,
/// credential or index is persisted, and no path is accepted from JavaScript.
final class IOSAudioCache: NSObject, URLSessionDownloadDelegate, @unchecked Sendable {
    static let shared = IOSAudioCache()
    private static let maxBytes: Int64 = 1024 * 1024 * 1024
    private static let reserve: Int64 = 128 * 1024 * 1024
    private static let lifetime: TimeInterval = 2 * 3600
    private let fm = FileManager.default
    private let folder: URL
    private let lane: OperationQueue = {
        let q = OperationQueue()
        q.name = "attune.ios.queue"
        q.maxConcurrentOperationCount = 1
        q.qualityOfService = .utility
        return q
    }()
    private lazy var session: URLSession = {
        let c = URLSessionConfiguration.ephemeral
        c.urlCache = nil
        c.httpCookieStorage = nil
        c.urlCredentialStorage = nil
        c.timeoutIntervalForRequest = 12
        c.timeoutIntervalForResource = 900
        c.httpMaximumConnectionsPerHost = 3
        c.allowsConstrainedNetworkAccess = false
        return URLSession(configuration: c, delegate: self, delegateQueue: lane)
    }()

    // Mutations and delegate calls run exclusively on lane.
    private final class Slot {
        let ticket: String
        let address: String
        var task: URLSessionDownloadTask?
        var file: URL?
        var until = Date().addingTimeInterval(IOSAudioCache.lifetime)
        var bytes: Int64 = 0
        var total: Int64 = 0
        var retry = false
        var attempts = 0
        var stopped = false
        init(_ ticket: String, _ address: String) {
            self.ticket = ticket
            self.address = address
        }
        var complete: Bool { file != nil && bytes == total && bytes > 0 }
    }
    private var slots: [Slot] = []
    private var current: Slot?

    init(base: URL = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0]) {
        folder = base.appendingPathComponent("AttunePlaybackV1", isDirectory: true)
        super.init()
        // This directory holds only cache files made by this class.
        try? fm.removeItem(at: folder)
        try? fm.createDirectory(at: folder, withIntermediateDirectories: true)
    }

    private static func ttl(_ res: HTTPURLResponse) -> TimeInterval {
        func field(_ name: String) -> String? { res.value(forHTTPHeaderField: name)?.lowercased() }
        let policy = field("Cache-Control") ?? ""
        if policy.contains("no-store") || policy.contains("no-cache") || field("Pragma")?.contains("no-cache") == true { return 0 }
        guard let age = TimeInterval(field("Age") ?? "0"), age.isFinite, age >= 0 else { return 0 }
        let parser = DateFormatter()
        parser.locale = Locale(identifier: "en_US_POSIX")
        parser.timeZone = TimeZone(secondsFromGMT: 0)
        parser.dateFormat = "EEE, dd MMM yyyy HH:mm:ss zzz"
        let issued = res.value(forHTTPHeaderField: "Date").flatMap { parser.date(from: $0) }
        let elapsed = max(age, -(issued?.timeIntervalSinceNow ?? 0))
        var ttl = lifetime
        var hasAge = false
        for entry in policy.split(separator: ",") {
            let value = entry.trimmingCharacters(in: .whitespaces)
            if !value.hasPrefix("max-age") { continue }
            let args = value.split(separator: "=", maxSplits: 1)
            guard !hasAge, args.count == 2, args[0].trimmingCharacters(in: .whitespaces) == "max-age",
                  let seconds = Int(args[1].trimmingCharacters(in: CharacterSet(charactersIn: " \""))) else { return 0 }
            ttl = min(ttl, TimeInterval(seconds) - elapsed)
            hasAge = true
        }
        if let raw = res.value(forHTTPHeaderField: "Expires") {
            guard let expiry = parser.date(from: raw) else { return 0 }
            ttl = min(ttl, expiry.timeIntervalSinceNow, expiry.timeIntervalSince(issued ?? Date()) - elapsed)
        }
        return ttl
    }

    private func check(_ slot: Slot, _ task: URLSessionDownloadTask) -> Bool {
        guard let res = task.response as? HTTPURLResponse, res.expectedContentLength > 0,
              res.expectedContentLength <= Self.maxBytes else { return false }
        let size = res.expectedContentLength
        if res.statusCode == 206 {
            guard res.value(forHTTPHeaderField: "Content-Range")?.lowercased() == "bytes 0-\(size-1)/\(size)" else { return false }
        } else if res.statusCode != 200 { return false }
        let type = res.mimeType ?? ""
        guard type.isEmpty || type.hasPrefix("audio/") || ["application/octet-stream", "application/ogg", "video/mp4"].contains(type)
        else { return false }
        let ttl = Self.ttl(res)
        guard ttl > 0 else { return false }
        let available = try? folder.resourceValues(forKeys: [.volumeAvailableCapacityKey]).volumeAvailableCapacity
        let outstanding = slots.reduce(Int64(0)) { $0 + ($1.task != nil && $1 !== slot ? max(0, $1.total - $1.bytes) : 0) }
        if let available = available, Int64(available) <= size + Self.reserve + outstanding { return false }
        slot.total = size
        slot.until = Date().addingTimeInterval(ttl)
        return true
    }

    private func stop(_ slot: Slot) {
        slot.task?.cancel()
        slot.task = nil
        slot.stopped = true
        slot.bytes = 0
        if let file = slot.file { try? fm.removeItem(at: file); slot.file = nil }
    }
    private func evict(_ slot: Slot) {
        stop(slot)
        slots.removeAll { $0 === slot }
        if slot === current { current = nil }
    }
    private func prune() {
        for item in slots where item !== current && item.until.timeIntervalSinceNow <= 0 { evict(item) }
        while slots.count > 12 {
            guard let old = slots.first(where: { $0 !== current }) else { break }
            evict(old)
        }
    }
    private func pump() {
        let ordered = [current].compactMap { $0 } + slots.filter { $0 !== current }
        var running = slots.filter { $0.task != nil }.count
        for slot in ordered where !slot.stopped && slot.task == nil && !slot.complete {
            // Leave a connection for the active player even with a long queue.
            if running >= (slot === current || current?.task != nil ? 3 : 2) { return }
            guard let url = URL(string: slot.address) else { continue }
            var req = URLRequest(url: url)
            req.setValue("identity", forHTTPHeaderField: "Accept-Encoding")
            let task = session.downloadTask(with: req)
            task.priority = slot === current ? URLSessionTask.highPriority : URLSessionTask.lowPriority
            slot.task = task
            slot.attempts += 1
            slot.bytes = 0
            slot.total = 0
            running += 1
            task.resume()
        }
    }

    enum Action { case warm, open, inspect, discard }
    func perform(_ action: Action, address: String, ticket: String, only: Bool = false,
                 resume: Bool = false, keep: Bool = false, reply: @escaping ([String: Any]) -> Void) {
        lane.addOperation {
            self.prune()
            if action == .discard {
                if let old = self.slots.first(where: { $0.ticket == ticket }), old !== self.current && !(keep && old.complete) {
                    self.evict(old)
                    self.pump()
                }
                reply([:])
                return
            }
            let empty: [String: Any] = ["bytes": 0, "complete": false, "finished": true, "totalBytes": 0]
            guard let url = URL(string: address), ["http", "https"].contains(url.scheme?.lowercased() ?? ""),
                  url.host?.isEmpty == false, url.user == nil, url.password == nil,
                  ticket.utf8.count <= 100 else { reply(empty); return }
            var found = self.slots.first { $0.ticket == ticket && $0.address == address }
            if let hit = found, let file = hit.file {
                // NSURL caches resourceValues. Re-stat the path in case iOS
                // reclaimed or truncated the file while we were backgrounded.
                let attrs = try? self.fm.attributesOfItem(atPath: file.path)
                let actual = (attrs?[.size] as? NSNumber)?.int64Value
                if actual != hit.total || hit.until.timeIntervalSinceNow <= 0 {
                    // Never remove an active file while its decoder may be seeking.
                    if hit !== self.current { self.evict(hit) }
                    found = nil
                }
            }
            if found == nil && !only && (action == .warm || action == .open) {
                let id = ticket.isEmpty || self.slots.contains(where: { $0.ticket == ticket }) ? UUID().uuidString : ticket
                let item = Slot(id, address)
                self.slots.append(item)
                found = item
            }
            guard let item = found, !only || item.complete else { reply(empty); return }
            if action == .open {
                self.current = item
                item.task?.priority = URLSessionTask.highPriority
                self.slots.removeAll { $0 === item }
                self.slots.append(item)
            }
            if resume && item.retry && item.attempts < 2 {
                item.retry = false
                item.stopped = false
            }
            self.prune()
            self.pump()
            var state: [String: Any] = [
                "ticket": item.ticket, "complete": item.complete, "bytes": item.bytes, "totalBytes": item.total,
                "pending": !item.stopped && !item.complete, "finished": item.stopped || item.complete,
                "ttlMs": max(0, Int(item.until.timeIntervalSinceNow * 1000))
            ]
            if action == .open, item.complete, let file = item.file { state["file"] = file.absoluteString }
            reply(state)
        }
    }

    func urlSession(_ session: URLSession, downloadTask task: URLSessionDownloadTask, didWriteData data: Int64,
                    totalBytesWritten written: Int64, totalBytesExpectedToWrite expected: Int64) {
        guard let item = slots.first(where: { $0.task === task }) else { return }
        guard (item.total > 0 || check(item, task)), written <= item.total else { stop(item); pump(); return }
        item.bytes = written
    }

    func urlSession(_ session: URLSession, downloadTask task: URLSessionDownloadTask, didFinishDownloadingTo temp: URL) {
        guard let item = slots.first(where: { $0.task === task }) else { return }
        defer { pump() }
        guard (item.total > 0 || check(item, task)), item.until.timeIntervalSinceNow > 0,
              let size = try? temp.resourceValues(forKeys: [.fileSizeKey]).fileSize, Int64(size) == item.total
        else { stop(item); return }
        let ext = Self.audioExtension(response: task.response, address: item.address)
        let target = folder.appendingPathComponent(UUID().uuidString).appendingPathExtension(ext)
        do {
            try fm.moveItem(at: temp, to: target)
            item.file = target
            let decoded = try AVAudioFile(forReading: target)
            guard decoded.length > 0 && decoded.fileFormat.sampleRate > 0 else { stop(item); return }
            item.bytes = Int64(size)
            item.task = nil
        } catch { stop(item) }
    }

    func urlSession(_ session: URLSession, task: URLSessionTask, didCompleteWithError error: Error?) {
        guard let item = slots.first(where: { $0.task === task }) else { return }
        item.retry = (error as? URLError)?.code != .cancelled && error != nil
        stop(item)
        pump()
    }

    static func audioExtension(response: URLResponse?, address: String) -> String {
        let types = ["audio/mp4":"m4a", "audio/x-m4a":"m4a", "audio/flac":"flac", "audio/x-flac":"flac",
                     "audio/wav":"wav", "audio/x-wav":"wav", "audio/mpeg":"mp3", "audio/aac":"aac",
                     "audio/aiff":"aiff", "audio/x-aiff":"aiff"]
        if let ext = types[response?.mimeType ?? ""] { return ext }
        let ext = URL(string: address)?.pathExtension.lowercased() ?? ""
        return types.values.contains(ext) ? ext : "mp3"
    }
}
