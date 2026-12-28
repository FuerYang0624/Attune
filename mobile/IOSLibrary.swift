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

    static func add(_ urls: [URL], to folder: URL) -> (Int, Int) {
        let fm = FileManager.default
        var copied = 0, skipped = 0
        for url in urls {
            // asCopy gives us an application-local temp copy, even for iCloud files.
            guard regularFile(url), (try? AVAudioFile(forReading: url)) != nil else { skipped += 1; continue }
            let title = url.deletingPathExtension().lastPathComponent
            var target = folder.appendingPathComponent(url.lastPathComponent)
            var index = 1
            while fm.fileExists(atPath: target.path) {
                if regularFile(target) && fm.contentsEqual(atPath: url.path, andPath: target.path) { break }
                index += 1
                target = folder.appendingPathComponent("\(title) (\(index)).\(url.pathExtension)")
            }
            guard !fm.fileExists(atPath: target.path) else { skipped += 1; continue }
            do {
                try fm.copyItem(at: url, to: target)
                copied += 1
            } catch { skipped += 1 }
        }
        return (copied, skipped)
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
                return ["key": key, "file": url.absoluteString, "title": tag(.commonKeyTitle) ?? fileTitle,
                        "artist": tag(.commonKeyArtist) ?? "本地音乐", "album": tag(.commonKeyAlbumName) ?? "",
                        "seconds": Double(file.length) / file.fileFormat.sampleRate]
            }
    }
}

extension AttuneLyrics: UIDocumentPickerDelegate, UIAdaptivePresentationControllerDelegate {
    @objc public func listMusic(_ call: CAPPluginCall) { readLibrary(call, files: []) }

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
                let (count, skipped) = IOSLibrary.add(files, to: dir)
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
