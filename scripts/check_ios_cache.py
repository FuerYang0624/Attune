"""Exercise the shipping Swift queue with generated silent PCM, not a music service."""
import io
import platform
import subprocess
import tempfile
import threading
import wave
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SWIFT = r'''
import Foundation

@main
struct CheckCache {
    static func main() async throws {
        let base = URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true)
        let source = CommandLine.arguments[2]
        let cache = IOSAudioCache(base: base)
        typealias Result = [String: Any]
        func call(_ type: IOSAudioCache.Action, _ name: String, only: Bool = false, keep: Bool = false,
                  address: String? = nil) async -> Result {
            await withCheckedContinuation { done in
                cache.perform(type, address: address ?? (source + name + ".wav"),
                              ticket: name, only: only, keep: keep) { done.resume(returning: $0) }
            }
        }
        func wait(_ name: String) async throws -> Result {
            for _ in 0..<250 {
                let s = await call(.inspect, name)
                if (s["finished"] as? Bool) == true { return s }
                try await Task.sleep(nanoseconds: 40000000)
            }
            fatalError("Timeout for \(name)")
        }
        let first = await call(.open, "active")
        precondition(first["pending"] as? Bool == true && first["file"] == nil)
        let upcoming = ["second", "third", "fourth", "fifth", "sixth"]
        for key in upcoming { _ = await call(.warm, key) }
        for key in ["active"] + upcoming {
            let state = try await wait(key)
            precondition(state["complete"] as? Bool == true, "\(key) \(state)")
            precondition(state["bytes"] as? Int64 == 9024044 && state["totalBytes"] as? Int64 == 9024044)
            precondition(state["file"] == nil)
        }
        // Reading a completed ticket must not touch the network.
        _ = await call(.discard, "third", keep: true)
        for key in upcoming {
            let complete = await call(.open, key, only: true)
            let file = URL(string: complete["file"] as! String)!
            precondition(file.isFileURL && file.path.hasPrefix(base.path))
            precondition((try? Data(contentsOf: file).count) == 9024044)
        }
        let wrong = await call(.open, "second", only: true, address: source + "wrong.wav")
        precondition(wrong["file"] == nil)
        _ = await call(.discard, "second")
        let dropped = await call(.open, "second", only: true)
        precondition(dropped["file"] == nil)
        let vanished = await call(.open, "fifth", only: true)
        try FileManager.default.removeItem(at: URL(string: vanished["file"] as! String)!)
        let missing = await call(.open, "fifth", only: true)
        precondition(missing["file"] == nil)
        for key in ["partial", "forbidden", "private", "expired", "html", "truncated"] {
            _ = await call(.warm, key)
            let bad = try await wait(key)
            precondition(bad["complete"] as? Bool == false, "Unexpected cache hit \(key)")
            let playback = await call(.open, key, only: true)
            precondition(playback["file"] == nil)
        }
        let local = await call(.open, "private", address:"file:///not-a-track")
        precondition(local["ticket"] == nil)
        print("Swift queue: current plus five tracks over 8 MiB, offline routes, eviction, rejection checks passed")
    }
}
'''


def test():
    if platform.system() != "Darwin":
        print("The native audio cache requires AVFAudio")
        return
    requests = []
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wav:
        wav.setparams((2, 2, 48000, 0, "NONE", ""))
        wav.writeframes(bytes(47 * 48000 * 4))
    data = buf.getvalue()
    assert len(data) == 9024044

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def do_GET(self):
            name = self.path[1:-4]
            requests.append(name)
            if name == "forbidden":
                self.send_error(403)
                return
            body = b"<html>not audio</html>" if name == "html" else data
            self.send_response(206 if name in ("partial", "third") else 200)
            self.send_header("Content-Type", "audio/wav")
            if name == "partial":
                self.send_header("Content-Range", f"bytes 0-{len(data)-1}/{len(data)*3}")
            if name == "third":
                self.send_header("Content-Range", f"bytes 0-{len(data)-1}/{len(data)}")
            self.send_header("Cache-Control", "no-store, max-age=300" if name == "private" else "max-age=300")
            self.send_header("Age", "301" if name == "expired" else "0")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            try:
                self.wfile.write(body[:5000] if name == "truncated" else body)
            except (BrokenPipeError, ConnectionResetError):
                pass  # Intentional cancellation of a rejected download.

    with tempfile.TemporaryDirectory() as tmp:
        src, binary = Path(tmp) / "Smoke.swift", Path(tmp) / "smoke"
        src.write_text(SWIFT)
        subprocess.run(["swiftc", "-parse-as-library", str(ROOT / "mobile/IOSAudioCache.swift"),
                        str(src), "-o", str(binary)], check=True, timeout=105)
        with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server:
            thread = threading.Thread(target=server.serve_forever, daemon=True)
            thread.start()
            try:
                subprocess.run([str(binary), tmp, f"http://127.0.0.1:{server.server_port}/"], check=True, timeout=30)
            finally:
                server.shutdown()
                thread.join()
    assert sorted(requests) == sorted(["active", "second", "third", "fourth", "fifth", "sixth",
                                       "partial", "forbidden", "private", "expired", "html", "truncated"]), requests


if __name__ == "__main__":
    test()
