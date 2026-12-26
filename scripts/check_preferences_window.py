"""Run the Windows/Linux window lifecycle offline with a pywebview stand-in."""
from pathlib import Path
import sys
from types import SimpleNamespace
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from desktop.cross_platform.preferences_bridge import register_preferences


class Event(list):
    def __iadd__(self, handler):
        self.append(handler)
        return self

    def fire(self, *args):
        for handler in self:
            handler(*args)


class Window:
    def __init__(self, title, url, **kwargs):
        self.events = SimpleNamespace(closed=Event(), resized=Event())
        self.title, self.url, self.options = title, url, kwargs
        self.scripts = []
        self.visible = True
        self.closed = False

    def expose(self, func):
        self.control = func

    def run_js(self, script):
        self.scripts.append(script)

    def get_current_url(self):
        return self.url

    def restore(self):
        self.show()

    def show(self):
        self.visible = True

    def hide(self):
        self.visible = False

    def destroy(self):
        self.closed = True
        self.events.closed.fire()


def test_preferences():
    home = 'http://127.0.0.1:18838/'
    player = Window('player', home + '?desktop=1')
    children = []

    def create(*args, **kwargs):
        children.append(Window(*args, **kwargs))
        return children[-1]

    with patch.dict(sys.modules, webview=SimpleNamespace(create_window=create)):
        frames = []
        register_preferences(player, home, lambda window, url: frames.append((window, url)))
        player.control({'kind': 'show'})
        player.control({'kind': 'show'})
        assert len(children) == 1
        child = children[0]
        assert child.url == home + 'static/preferences.html'
        assert frames == [(child, child.url)]
        assert child.options['resizable'] and child.options['width'] > 900
        send = child.options['js_api'].attune_panel
        send({'kind': 'ready'})
        assert len(player.scripts) == 1 and '"ready"' in player.scripts[0]
        player.control({'kind': 'view', 'html': 'first'})
        assert len(child.scripts) == 1 and '"first"' in child.scripts[0]
        player.control({'kind': 'hide'})
        assert not child.visible and player.visible
        player.control({'kind': 'show'})
        assert child.visible and len(children) == 1

        # Neither webview can continue to relay messages after navigation.
        for target in (child, player):
            saved = target.url
            for other in ('https://example.invalid/', home + 'unexpected', home.replace('838', '839')):
                target.url = other
                send({'kind': 'control'})
                player.control({'kind': 'view', 'html': 'blocked'})
                assert len(player.scripts) == len(child.scripts) == 1
            target.url = saved
        child.events.resized.fire(1170, 820)
        child.destroy()
        assert '"closed"' in player.scripts[-1] and not player.closed
        player.control({'kind': 'show'})
        send({'kind': 'dismiss'})  # Late message from the previous window.
        assert len(children) == 2 and len(player.scripts) == 2
        assert children[-1].options['width'] == 1170 and children[-1].options['height'] == 820
        player.control({'kind': 'close'})
        assert children[-1].closed
        player.control({'kind': 'show'})
        player.destroy()
        assert children[-1].closed and len(player.scripts) == 2


if __name__ == '__main__':
    test_preferences()
    print('PASS detached window lifecycle, state, navigation guards and shutdown')
