"""Run the native Swift prefix reader against a local misbehaving test server."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import platform
import subprocess
import tempfile
import threading

ROOT = Path(__file__).resolve().parents[1]
SWIFT = r'''
import Foundation
@main
struct Smoke {
    static func main() async throws {
        let root = CommandLine.arguments[1]
        for name in ["partial", "ignore", "denied"] {
            let (response, data) = try await IOSAudioPrefix.read(root + name)
            if name == "denied" {
                precondition(response.statusCode == 403 && data.isEmpty)
            } else {
                precondition(response.statusCode == (name == "partial" ? 206 : 200))
                precondition(data == Data(repeating: 65, count: 4096))
            }
        }
        do {
            _ = try await IOSAudioPrefix.read(root + "wrong")
            fatalError("Wrong offset accepted as a valid header")
        } catch URLError.badServerResponse {}
        do {
            _ = try await IOSAudioPrefix.read("file:///not-a-remote-file")
            fatalError("Local file accepted by the network reader")
        } catch URLError.badURL {}
    }
}
'''


def test():
    if platform.system() != "Darwin":
        print("Native transport test requires macOS")
        return
    paths = []
    done = threading.Event()

    class Server(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def do_GET(self):
            paths.append((self.path, self.headers.get("Range")))
            if self.path == "/denied":
                self.send_error(403)
                return
            ignore = self.path == "/ignore"
            self.send_response(200 if ignore else 206)
            if not ignore:
                offset = "200-4295" if self.path == "/wrong" else "0-4095"
                self.send_header("Content-Range", "bytes " + offset + "/12345678")
            self.send_header("Content-Length", "12345678" if ignore else "4096")
            self.send_header("Content-Type", "audio/mpeg")
            self.end_headers()
            self.wfile.write(b"A" * (32768 if ignore else 4096))
            if ignore:
                # Never finish this response. A whole-body downloader will time out.
                done.wait(8)

    with tempfile.TemporaryDirectory() as tmp:
        src, binary = Path(tmp) / "Test.swift", Path(tmp) / "test"
        src.write_text(SWIFT)
        subprocess.run(["swiftc", "-parse-as-library", str(ROOT / "mobile/IOSAudioPrefix.swift"),
                        str(src), "-o", str(binary)], check=True, timeout=100)
        with ThreadingHTTPServer(("127.0.0.1", 0), Server) as server:
            thread = threading.Thread(target=server.serve_forever, daemon=True)
            thread.start()
            try:
                subprocess.run([str(binary), f"http://127.0.0.1:{server.server_port}/"],
                               check=True, timeout=10)
            finally:
                done.set()
                server.shutdown()
                thread.join()
    assert paths == [("/" + key, "bytes=0-4095") for key in ["partial", "ignore", "denied", "wrong"]], paths
    print("Swift audio header bounds, ignored Range, wrong offset, forbidden and local URLs passed")


if __name__ == "__main__":
    test()
