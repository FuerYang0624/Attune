// Registered by prepare_ios.py after capacitor sync.
import AVFAudio
import Network
@objc(AttuneLyrics)
public final class AttuneLyrics: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "AttuneLyrics"
    public let jsName = "AttuneLyrics"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "setLauncherIcon", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setLyricsAwake", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "configurePlayback", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getAudioState", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openInstallGuide", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "importMusic", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "readAudioPrefix", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "saveAudio", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "queueAudio", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "listMusic", returnType: CAPPluginReturnPromise)
    ]

    private let route = NWPathMonitor()
    private var previousRoute = ""
    private var interrupted = false
    fileprivate var importCall: CAPPluginCall?

    public override func load() {
        super.load()
        route.pathUpdateHandler = { [weak self] path in
            guard let self = self else { return }
            let kind = path.usesInterfaceType(.cellular) ? "cellular" : path.usesInterfaceType(.wifi) ? "wifi" : "other"
            let next = path.status == .satisfied ? kind : "offline"
            defer { self.previousRoute = next }
            if !self.previousRoute.isEmpty && next != self.previousRoute && next != "offline" {
                self.notifyListeners("routeChanged", data: ["transport": next])
            }
        }
        route.start(queue: .main)
        NotificationCenter.default.addObserver(self, selector: #selector(interruption(_:)),
            name: AVAudioSession.interruptionNotification, object: AVAudioSession.sharedInstance())
        NotificationCenter.default.addObserver(self, selector: #selector(routeChanged(_:)),
            name: AVAudioSession.routeChangeNotification, object: AVAudioSession.sharedInstance())
    }

    deinit {
        route.cancel()
        NotificationCenter.default.removeObserver(self)
    }

    @objc public func setLauncherIcon(_ call: CAPPluginCall) {
        guard let id = call.getString("id"),
              let primary = Bundle.main.object(forInfoDictionaryKey: "AttunePrimaryIcon") as? String else {
            call.reject("未识别图标")
            return
        }
        let checkOnly = call.getBool("checkOnly") ?? false
        DispatchQueue.main.async {
            let app = UIApplication.shared
            let name: String? = id == primary ? nil : id
            if name != nil {
                let installed = ["CFBundleIcons", "CFBundleIcons~ipad"].contains { key in
                    let icons = Bundle.main.object(forInfoDictionaryKey: key) as? [String:Any]
                    let variants = icons?["CFBundleAlternateIcons"] as? [String:Any]
                    return variants?[id] != nil
                }
                guard installed else { call.reject("未识别图标"); return }
            }
            if app.alternateIconName == name {
                call.resolve(["changed": false, "matches": true])
                return
            }
            guard app.supportsAlternateIcons else { call.resolve(["unavailable": true]); return }
            // iOS shows a system alert on changes. Restore the in-app artwork
            // silently and let the user decide whether to apply it on launch.
            guard !checkOnly else { call.resolve(["matches": false]); return }
            guard app.applicationState == .active else { call.reject("请回到前台切换"); return }
            app.setAlternateIconName(name) { error in
                if error != nil { call.reject("暂时无法更换主屏幕图标") }
                else { call.resolve(["changed": true, "matches": true]) }
            }
        }
    }

    @objc public func queueAudio(_ call: CAPPluginCall) {
        let action: IOSAudioCache.Action
        switch call.getString("action") {
        case "warm": action = .warm
        case "open": action = .open
        case "inspect": action = .inspect
        case "discard": action = .discard
        default: call.reject("无效的缓存请求"); return
        }
        IOSAudioCache.shared.perform(action, address: call.getString("url") ?? "",
            ticket: call.getString("ticket") ?? "", only: call.getBool("cacheOnly") ?? false,
            resume: call.getBool("resume") ?? false, keep: call.getBool("keepComplete") ?? false) {
            call.resolve($0)
        }
    }

    @objc public func readAudioPrefix(_ call: CAPPluginCall) {
        let url = call.getString("url") ?? ""
        Task {
            do {
                let (response, data) = try await IOSAudioPrefix.read(url)
                call.resolve(["status": response.statusCode, "bytes": data.base64EncodedString(),
                              "contentType": response.mimeType ?? "",
                              "range": response.value(forHTTPHeaderField: "Content-Range") ?? "",
                              "size": String(response.expectedContentLength)])
            } catch {
                // Media playback can still succeed when a host rejects probes.
                call.reject("音频头暂时无法读取")
            }
        }
    }

    @objc public func configurePlayback(_ call: CAPPluginCall) {
        let mix = call.getBool("mix") ?? true
        DispatchQueue.main.async {
            do {
                // WebKit activates the session when media actually starts.
                try AVAudioSession.sharedInstance().setCategory(.playback, mode: .default,
                    options: mix ? [.mixWithOthers] : [])
                call.resolve()
            } catch { call.reject("无法设置播放模式", nil, error) }
        }
    }

    @objc public func getAudioState(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            call.resolve(["active": self.interrupted, "interrupted": self.interrupted])
        }
    }

    @objc private func interruption(_ note: Notification) {
        guard let raw = note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt,
              let type = AVAudioSession.InterruptionType(rawValue: raw) else { return }
        let rawOptions = note.userInfo?[AVAudioSessionInterruptionOptionKey] as? UInt ?? 0
        let resume = AVAudioSession.InterruptionOptions(rawValue: rawOptions).contains(.shouldResume)
        DispatchQueue.main.async {
            self.interrupted = type == .began
            self.notifyListeners("recordingChanged", data: [
                "active": self.interrupted, "interrupted": true, "canResume": resume
            ])
        }
    }

    @objc private func routeChanged(_ note: Notification) {
        guard let raw = note.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt,
              AVAudioSession.RouteChangeReason(rawValue: raw) == .oldDeviceUnavailable else { return }
        DispatchQueue.main.async { self.notifyListeners("outputDisconnected", data: [:]) }
    }

    @objc public func setLyricsAwake(_ call: CAPPluginCall) {
        let enabled = call.getBool("enabled") ?? false
        DispatchQueue.main.async {
            UIApplication.shared.isIdleTimerDisabled = enabled
            call.resolve()
        }
    }
}
