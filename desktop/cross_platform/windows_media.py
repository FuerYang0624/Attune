"""Allow the Attune player's asynchronous starts in its own WebView2 only."""

from urllib.parse import urlsplit


def _player_origin(url):
    try:
        page = urlsplit(str(url))
        if (page.scheme == "http" and page.hostname == "127.0.0.1" and page.port
                and page.path in ("", "/") and page.netloc == f"127.0.0.1:{page.port}"):
            return page.netloc
    except ValueError:
        pass
    return None


def register_player_media(window, address):
    """Install on the native UI thread before WebView2 navigates to the player."""
    origin = _player_origin(address)
    if not origin:
        raise ValueError("Expected the local player address")
    state = {"event": "waiting", "allowed": 0}

    def attach(core):
        from Microsoft.Web.WebView2.Core import CoreWebView2PermissionKind, CoreWebView2PermissionState

        def permission_requested(sender, args):
            if args.PermissionKind == CoreWebView2PermissionKind.Microphone:
                args.State = CoreWebView2PermissionState.Deny
                args.SavesInProfile = False
                return
            if args.PermissionKind != CoreWebView2PermissionKind.Autoplay:
                return
            if _player_origin(args.Uri) != origin:
                return
            try:
                # A later launch may bind a different port. Never give other
                # loopback services a lasting permission in the same profile.
                args.SavesInProfile = False
                args.State = CoreWebView2PermissionState.Allow
                state["allowed"] += 1
            except Exception as exc:
                state["event"] = type(exc).__name__

        core.PermissionRequested += permission_requested
        state["event"] = "listening"

    def initialized(sender, args):
        if args.IsSuccess:
            attach(sender.CoreWebView2)

    def before_show():
        view = window.native.webview
        if view.CoreWebView2 is None:
            view.CoreWebView2InitializationCompleted += initialized
        else:
            attach(view.CoreWebView2)

    window.events.before_show += before_show
    return state
