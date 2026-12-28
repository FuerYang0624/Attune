// Appended to an isolated simulator build after the release IPA is archived.
#if targetEnvironment(simulator)
import WebKit
private func reportSmoke(_ delay: Double = 0.3) {
    DispatchQueue.main.asyncAfter(deadline: .now() + delay) {
        func findWebView(_ root: UIView) -> WKWebView? {
            if let web = root as? WKWebView { return web }
            for child in root.subviews {
                if let web = findWebView(child) { return web }
            }
            return nil
        }
        guard let root = (UIApplication.shared.delegate as? AppDelegate)?.window,
              let web = findWebView(root) else { reportSmoke(); return }
        let port = Int(ProcessInfo.processInfo.environment["ATTUNE_QA_PORT"] ?? "") ?? 0
        web.evaluateJavaScript("window.__attunePort=\(port);window.__attuneIOSResult || ''") { value, _ in
            if let text = value as? String, !text.isEmpty {
                let result = FileManager.default.temporaryDirectory.appendingPathComponent("attune-ci.json")
                try? text.write(to: result, atomically: true, encoding: .utf8)
            }
            reportSmoke()
        }
    }
}
#endif
