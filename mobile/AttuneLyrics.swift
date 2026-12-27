// Registered by prepare_ios.py after capacitor sync.
@objc(AttuneLyrics)
public final class AttuneLyrics: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "AttuneLyrics"
    public let jsName = "AttuneLyrics"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "setLyricsAwake", returnType: CAPPluginReturnPromise)
    ]

    @objc public func setLyricsAwake(_ call: CAPPluginCall) {
        let enabled = call.getBool("enabled") ?? false
        DispatchQueue.main.async {
            UIApplication.shared.isIdleTimerDisabled = enabled
            call.resolve()
        }
    }
}
