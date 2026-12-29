"""Exercise the WebView2 permission callback off Windows, before the packaged check."""
from pathlib import Path
import sys
from types import SimpleNamespace
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from desktop.cross_platform.windows_media import register_player_media


class Signal:
    def __init__(self):
        self.handlers = []

    def __iadd__(self, fn):
        self.handlers.append(fn)
        return self

    def send(self, *args):
        for fn in self.handlers:
            fn(*args)


def check(ready):
    core = SimpleNamespace(PermissionRequested=Signal())
    view = SimpleNamespace(CoreWebView2=core if ready else None, CoreWebView2InitializationCompleted=Signal())
    window = SimpleNamespace(native=SimpleNamespace(webview=view), events=SimpleNamespace(before_show=Signal()))
    unsafe = ["https://example.invalid/", "http://127.0.0.1/", "http://127.0.0.1:5050.evil.invalid/",
              "http://user@127.0.0.1:5050/", "http://127.0.0.1:5050/preferences", "about:blank"]
    for url in unsafe:
        try:
            register_player_media(window, url)
        except ValueError:
            continue
        raise AssertionError(url)
    kind = SimpleNamespace(Autoplay=9, Microphone=1)
    states = SimpleNamespace(Allow=1, Deny=2)
    api = SimpleNamespace(CoreWebView2PermissionKind=kind, CoreWebView2PermissionState=states)
    origin = "http://127.0.0.1:5050"
    with patch.dict(sys.modules, {"Microsoft.Web.WebView2.Core": api}):
        state = register_player_media(window, origin + "/?desktop=1")
        window.events.before_show.send()
        if not ready:
            assert not core.PermissionRequested.handlers
            view.CoreWebView2 = core
            view.CoreWebView2InitializationCompleted.send(view, SimpleNamespace(IsSuccess=True))
        assert state["event"] == "listening" and len(core.PermissionRequested.handlers) == 1
        for url in (unsafe + ["http://127.0.0.1:5051/", origin, origin + "/", origin + "/?desktop=1"]):
            for request in (9, 1, 2, 6):
                args = SimpleNamespace(Uri=url, PermissionKind=request, SavesInProfile=True, State=0)
                core.PermissionRequested.send(core, args)
                if request == kind.Autoplay and url in [origin, origin + "/", origin + "/?desktop=1"]:
                    assert not args.SavesInProfile and args.State == states.Allow
                elif request == kind.Microphone:
                    assert not args.SavesInProfile and args.State == states.Deny
                else:
                    assert args.SavesInProfile and args.State == 0
        assert state["allowed"] == 3


if __name__ == "__main__":
    check(True)
    check(False)
    print("PASS WebView2 autoplay on the current player only, no profile changes or unrelated grants")
