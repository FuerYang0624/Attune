"""Offline host protocol and local-page isolation, also runnable off Windows."""
import sys
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from desktop.cross_platform import windows_frame as frame


def test_bridge():
    for path in ["/", "/static/preferences.html"]:
        home = "http://127.0.0.1:5050" + path
        window = SimpleNamespace(events=SimpleNamespace(loaded=SimpleNamespace(is_set=lambda:False)),
                                 native=SimpleNamespace(Invoke=lambda fn:fn()))
        window.url = home + "?desktop=1"
        window.get_current_url = lambda: window.url
        window.expose = lambda fn: setattr(window, "send", fn)
        frame.register_frame(window, "https://example.invalid/")
        assert not hasattr(window, "send")
        frame.register_frame(window, home)
        with patch.object(frame, "_perform", return_value={"maximized":True}) as perform, \
                patch.dict(sys.modules, System=SimpleNamespace(Action=lambda fn:fn)):
            for command in ["attach","state","toggle","minimize","move","right","menu","close"]:
                assert window.send(command)["maximized"]
                perform.assert_called_with(window.native, command)
            perform.reset_mock()
            for value in ({"x":1},"unknown","",None):
                assert window.send(value) is None
            for window.url in (home.replace(":5050",":5051"), home+"other", "https://example.invalid/"):
                assert window.send("close") is None
            perform.assert_not_called()


if __name__ == "__main__":
    test_bridge()
    print("PASS Windows local-page checks and command allowlist")
