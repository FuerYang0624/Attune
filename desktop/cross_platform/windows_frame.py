"""Keep the WinForms sizing frame, Aero Snap and system menu around a web caption."""

import ctypes
from ctypes import wintypes
from urllib.parse import urlsplit


# Keep callbacks alive until Windows destroys each HWND, including while the
# preferences window is hidden or the Python owner is already being released.
_hooks = {}


def _zoomed(hwnd):
    return bool(ctypes.windll.user32.IsZoomed(wintypes.HWND(hwnd)))


def _install(hwnd):
    """Run on the owning STA. Reclaim just the title, never the resize borders."""
    import win32con
    import win32gui

    if hwnd in _hooks:
        return

    lib = ctypes.WinDLL("comctl32", use_last_error=True)
    signature = (wintypes.HWND, wintypes.UINT, wintypes.WPARAM, wintypes.LPARAM)
    callback = ctypes.WINFUNCTYPE(ctypes.c_ssize_t, *signature, ctypes.c_size_t, ctypes.c_size_t)
    lib.SetWindowSubclass.argtypes = (wintypes.HWND, callback, ctypes.c_size_t, ctypes.c_size_t)
    lib.RemoveWindowSubclass.argtypes = (wintypes.HWND, callback, ctypes.c_size_t)
    lib.DefSubclassProc.argtypes = signature
    lib.DefSubclassProc.restype = ctypes.c_ssize_t

    @callback
    def frame(handle, message, wparam, lparam, subclass_id, _data):
        if message == win32con.WM_NCDESTROY:
            lib.RemoveWindowSubclass(handle, frame, subclass_id)
            _hooks.pop(handle, None)
        if message == win32con.WM_NCCALCSIZE and wparam:
            # The first RECT in NCCALCSIZE_PARAMS is in screen coordinates.
            # Defer to Windows for taskbar / per-monitor DPI and the other
            # edges. A maximized window extends beyond the work area on top
            # by the same invisible frame thickness as at the left edge.
            rect = wintypes.RECT.from_address(lparam)
            left, top = rect.left, rect.top
            lib.DefSubclassProc(handle, message, wparam, lparam)
            rect.top = top + (rect.left - left if _zoomed(handle) else 0)
            return 0
        return lib.DefSubclassProc(handle, message, wparam, lparam)

    if not lib.SetWindowSubclass(hwnd, frame, 1, 0):
        raise ctypes.WinError(ctypes.get_last_error())
    _hooks[hwnd] = frame
    try:
        win32gui.SetWindowPos(hwnd, 0, 0, 0, 0, 0, win32con.SWP_FRAMECHANGED |
                             win32con.SWP_NOMOVE | win32con.SWP_NOSIZE |
                             win32con.SWP_NOZORDER | win32con.SWP_NOACTIVATE)
    except Exception:
        if lib.RemoveWindowSubclass(hwnd, frame, 1):
            del _hooks[hwnd]
        raise


def _perform(form, command):
    import win32api
    import win32con as c
    import win32gui

    hwnd = form.Handle.ToInt64()
    if command == "attach":
        _install(hwnd)
    if hwnd not in _hooks:
        return None
    zoomed = _zoomed(hwnd)
    if command in ("minimize", "toggle", "close"):
        action = {"minimize": c.SC_MINIMIZE, "close": c.SC_CLOSE,
                  "toggle": c.SC_RESTORE if zoomed else c.SC_MAXIMIZE}[command]
        win32gui.PostMessage(hwnd, c.WM_SYSCOMMAND, action, 0)
    elif command in ("move", "menu", "top", "left", "right"):
        x, y = win32gui.GetCursorPos()
        position = ((y & 0xffff) << 16) | (x & 0xffff)
        if command == "menu":
            win32gui.PostMessage(hwnd, c.WM_NCRBUTTONUP, c.HTCAPTION, position)
        else:
            primary = c.VK_RBUTTON if win32api.GetSystemMetrics(c.SM_SWAPBUTTON) else c.VK_LBUTTON
            if not win32api.GetAsyncKeyState(primary) & 0x8000:
                return {"maximized": zoomed}
            # No streamed JS coordinates. Windows owns the entire drag loop.
            target = {"move": c.HTCAPTION, "top": c.HTTOP,
                      "left": c.HTTOPLEFT, "right": c.HTTOPRIGHT}[command]
            ctypes.windll.user32.ReleaseCapture()
            win32gui.PostMessage(hwnd, c.WM_NCLBUTTONDOWN, target, position)
    return {"maximized": zoomed}


def register_frame(window, address):
    """Only the expected local page can control its own top-level HWND."""
    origin = urlsplit(address)
    if origin.scheme != "http" or origin.hostname != "127.0.0.1" or not origin.port:
        return

    def attune_frame(command):
        if command not in ("attach", "state", "toggle", "minimize", "close",
                           "move", "menu", "top", "left", "right"):
            return
        page = urlsplit(window.get_current_url() or "")
        if (page.scheme, page.netloc, page.path) != (origin.scheme, origin.netloc, origin.path):
            return
        from System import Action
        result = None

        def execute():
            nonlocal result
            result = _perform(window.native, command)

        window.native.Invoke(Action(execute))
        return result

    window.expose(attune_frame)
    # A child created on demand may have completed navigation before expose().
    if window.events.loaded.is_set():
        window.run_js("window.AttuneFrame?.connect()")


def smoke_test():
    """Check a real, never-shown WinForms HWND in the Windows package test."""
    import win32con
    import win32gui
    from System.Windows.Forms import Form

    form = Form()
    form.Text = "Attune"
    hwnd = form.Handle.ToInt64()
    try:
        before = win32gui.GetClientRect(hwnd)
        if _perform(form, "attach") != {"maximized": False}:
            raise RuntimeError("Window controls failed to attach")
        after = win32gui.GetClientRect(hwnd)
        style = win32gui.GetWindowLong(hwnd, win32con.GWL_STYLE)
        if before[2] != after[2] or before[3] >= after[3] or not style & win32con.WS_THICKFRAME:
            raise RuntimeError("Expected a reclaimed caption and native resizing edges")
    finally:
        form.Dispose()
    if hwnd in _hooks:
        raise RuntimeError("Window frame hook survived its HWND")
