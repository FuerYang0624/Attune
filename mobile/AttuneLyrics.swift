// Registered by prepare_ios.py after capacitor sync.
import AVFAudio
@objc(AttuneLyrics)
public final class AttuneLyrics: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "AttuneLyrics"
    public let jsName = "AttuneLyrics"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "setLyricsAwake", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "configurePlayback", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getAudioState", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openInstallGuide", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "importMusic", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "readAudioPrefix", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "listMusic", returnType: CAPPluginReturnPromise)
    ]

    private var interrupted = false
    fileprivate var importCall: CAPPluginCall?

    public override func load() {
        super.load()
        NotificationCenter.default.addObserver(self, selector: #selector(interruption(_:)),
            name: AVAudioSession.interruptionNotification, object: AVAudioSession.sharedInstance())
        NotificationCenter.default.addObserver(self, selector: #selector(routeChanged(_:)),
            name: AVAudioSession.routeChangeNotification, object: AVAudioSession.sharedInstance())
    }

    deinit { NotificationCenter.default.removeObserver(self) }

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
