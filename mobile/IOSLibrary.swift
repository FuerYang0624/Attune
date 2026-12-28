// Copied into the Capacitor app target by prepare_ios.py. The bridge enumerates
// one app-owned folder. It never opens a path supplied by a playlist or JS.
import UniformTypeIdentifiers
import CryptoKit
import AVFoundation

private enum IOSLibrary {
    static let worker = DispatchQueue(label: "attune.ios.music", qos: .userInitiated)
    static let extensions: Set<String> = ["mp3", "m4a", "aac", "wav", "flac", "aif", "aiff", "caf"]

    static func directory() throws -> URL {
        let fm = FileManager.default
        let root = try fm.url(for: .documentDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
        let folder = root.appendingPathComponent("Music", isDirectory: true)
        try fm.createDirectory(at: folder, withIntermediateDirectories: true)
        let flags = try folder.resourceValues(forKeys: [.isSymbolicLinkKey, .isDirectoryKey])
        guard flags.isDirectory == true, flags.isSymbolicLink != true else { throw CocoaError(.fileReadInvalidFileName) }
        return folder
    }

    static func regularFile(_ url: URL) -> Bool {
        guard url.isFileURL, extensions.contains(url.pathExtension.lowercased()),
              let attrs = try? url.resourceValues(forKeys: [.isRegularFileKey, .isSymbolicLinkKey, .fileSizeKey])
        else { return false }
        return attrs.isRegularFile == true && attrs.isSymbolicLink != true && (attrs.fileSize ?? 0) > 0
    }

    static func add(_ urls: [URL], to folder: URL) -> (copied: Int, skipped: Int, identical: Int) {
        let fm = FileManager.default
        var copied = 0, skipped = 0, identical = 0
        for url in urls {
            // asCopy gives us an application-local temp copy, even for iCloud files.
            guard regularFile(url), (try? AVAudioFile(forReading: url)) != nil else { skipped += 1; continue }
            let title = url.deletingPathExtension().lastPathComponent
            var target = folder.appendingPathComponent(url.lastPathComponent)
            var index = 1
            while fm.fileExists(atPath: target.path) {
                if regularFile(target) && fm.contentsEqual(atPath: url.path, andPath: target.path) { identical += 1; break }
                index += 1
                target = folder.appendingPathComponent("\(title) (\(index)).\(url.pathExtension)")
            }
            guard !fm.fileExists(atPath: target.path) else { skipped += 1; continue }
            do {
                try fm.copyItem(at: url, to: target)
                copied += 1
            } catch { skipped += 1 }
        }
        return (copied, skipped, identical)
    }

    static func tracks(in folder: URL) throws -> [JSObject] {
        let files = try FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil,
                                                                 options: [.skipsHiddenFiles])
        return files.sorted { $0.lastPathComponent.localizedStandardCompare($1.lastPathComponent) == .orderedAscending }
            .compactMap { url -> JSObject? in
                guard regularFile(url), let file = try? AVAudioFile(forReading: url),
                      file.length > 0, file.fileFormat.sampleRate > 0 else { return nil }
                let asset = AVURLAsset(url: url)
                let tags = asset.commonMetadata
                func tag(_ key: AVMetadataKey) -> String? {
                    let value = tags.first { $0.commonKey == key }?.stringValue?
                        .trimmingCharacters(in: .whitespacesAndNewlines)
                    guard let value = value, !value.isEmpty else { return nil }
                    return String(value.prefix(250))
                }
                // The container path may change on every installation.
                let key = SHA256.hash(data: Data(url.lastPathComponent.utf8)).map { String(format: "%02x", $0) }.joined()
                let fileTitle = url.deletingPathExtension().lastPathComponent
                let split = fileTitle.components(separatedBy: " - ")
                let fallback = split.count == 2 ? (split[0], split[1]) : (fileTitle, "本地音乐")
                return ["key": key, "file": url.absoluteString, "title": tag(.commonKeyTitle) ?? fallback.0,
                        "artist": tag(.commonKeyArtist) ?? fallback.1, "album": tag(.commonKeyAlbumName) ?? "",
                        "seconds": Double(file.length) / file.fileFormat.sampleRate]
            }
    }
}

extension AttuneLyrics: UIDocumentPickerDelegate, UIAdaptivePresentationControllerDelegate {
    @objc public func listMusic(_ call: CAPPluginCall) { readLibrary(call, files: []) }

    // Explicit saves use the app's Music folder. A transfer is not a
    // successful download until the resulting file is readable and complete.
    @objc public func saveAudio(_ call: CAPPluginCall) {
        guard let address = call.getString("url"), let url = URL(string: address),
              ["http", "https"].contains(url.scheme?.lowercased() ?? ""), url.host?.isEmpty == false,
              url.user == nil, url.password == nil,
              let name = call.getString("name")?.trimmingCharacters(in: .whitespacesAndNewlines),
              !name.isEmpty, !name.hasPrefix("."), !name.contains("/"), !name.contains("\\"),
              name.rangeOfCharacter(from: .controlCharacters) == nil else {
            call.reject("请检查文件名或下载地址")
            return
        }
        let expected = call.getDouble("seconds") ?? 0
        let config = URLSessionConfiguration.ephemeral
        config.urlCredentialStorage = nil
        config.httpCookieStorage = nil
        config.urlCache = nil
        config.timeoutIntervalForRequest = 20
        let session = URLSession(configuration: config)
        Task {
            defer { session.finishTasksAndInvalidate() }
            let fm = FileManager.default
            let tmp = fm.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
            do {
                let (temp, raw) = try await session.download(from: url)
                defer { try? fm.removeItem(at: temp) }
                let bytes = try temp.resourceValues(forKeys: [.fileSizeKey]).fileSize ?? 0
                guard let res = raw as? HTTPURLResponse, bytes > 0,
                      res.statusCode == 200 || (res.statusCode == 206 &&
                          res.value(forHTTPHeaderField: "Content-Range")?.lowercased() == "bytes 0-\(bytes-1)/\(bytes)"),
                      res.expectedContentLength < 0 || res.expectedContentLength == Int64(bytes)
                else { call.reject("未收到完整音频"); return }
                let ext = IOSAudioCache.audioExtension(response: res, address: address)
                try fm.createDirectory(at: tmp, withIntermediateDirectories: false)
                var stem = name
                while stem.utf8.count > 220 { stem.removeLast() }
                guard !stem.isEmpty else { try? fm.removeItem(at: tmp); call.reject("文件名过长"); return }
                let file = tmp.appendingPathComponent(stem + "." + ext)
                try fm.moveItem(at: temp, to: file)
                let audio = try AVAudioFile(forReading: file)
                let duration = Double(audio.length) / audio.fileFormat.sampleRate
                guard duration.isFinite, duration > 0, !(expected - duration > 12 && (duration <= 61 || duration < expected * 0.8))
                else { try? fm.removeItem(at: tmp); call.reject("文件可能仅包含试听片段"); return }
                IOSLibrary.worker.async {
                    defer { try? fm.removeItem(at: tmp) }
                    do {
                        let dir = try IOSLibrary.directory()
                        let (added, _, identical) = IOSLibrary.add([file], to: dir)
                        // Duplicates are already in the library. Don't report
                        // an I/O error as a successful new save.
                        guard added == 1 || identical == 1
                        else { call.reject("无法保存到本地音乐，请检查储存空间"); return }
                        call.resolve(["added": added])
                    } catch { call.reject("无法读取本机音乐目录") }
                }
            } catch {
                try? fm.removeItem(at: tmp)
                call.reject("下载中断或音频无法解码，请重试")
            }
        }
    }

    @objc public func importMusic(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let host = self.bridge?.viewController, host.presentedViewController == nil, self.importCall == nil
            else { call.reject("请先关闭其他窗口"); return }
            let picker = UIDocumentPickerViewController(forOpeningContentTypes: [.audio], asCopy: true)
            self.importCall = call
            picker.delegate = self
            picker.allowsMultipleSelection = true
            picker.presentationController?.delegate = self
            host.present(picker, animated: true)
        }
    }

    public func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        guard let call = importCall else { return }
        importCall = nil
        readLibrary(call, files: urls)
    }

    public func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) { endImport() }
    public func presentationControllerDidDismiss(_ presentationController: UIPresentationController) { endImport() }

    private func endImport() {
        importCall?.resolve(["cancelled": true])
        importCall = nil
    }

    private func readLibrary(_ call: CAPPluginCall, files: [URL]) {
        IOSLibrary.worker.async {
            do {
                let dir = try IOSLibrary.directory()
                let (count, skipped, _) = IOSLibrary.add(files, to: dir)
                let tracks = try IOSLibrary.tracks(in: dir)
                call.resolve(["tracks": tracks, "added": count, "skipped": skipped])
            } catch { call.reject("无法读取本机音乐目录") }
        }
    }

    @objc public func openInstallGuide(_ call: CAPPluginCall) {
        let version = call.getString("version") ?? ""
        guard version.range(of: #"^[0-9]{1,5}\.[0-9]{1,5}\.[0-9]{1,5}$"#, options: .regularExpression) != nil,
              let url = URL(string: "https://github.com/FuerYang0624/Attune/blob/v\(version)/mobile/IOS.md")
        else { call.reject("版本号无效"); return }
        DispatchQueue.main.async {
            UIApplication.shared.open(url, options: [:]) { opened in
                if opened { call.resolve() } else { call.reject("无法打开安装说明") }
            }
        }
    }
}
