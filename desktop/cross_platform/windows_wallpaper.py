"""JPEG/PNG save and Windows desktop wallpaper actions for the local WebView2 window."""

import base64
import binascii
import ctypes
import hashlib
import os
from pathlib import Path
import re
import tempfile
import threading
from urllib.parse import urlsplit


_MAX_BYTES = 12 * 1024 * 1024
_JPEG_PREFIX = "data:image/jpeg;base64,"
_PNG_PREFIX = "data:image/png;base64,"
_PNG_START = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR"
_PNG_END = b"\x00\x00\x00\x00IEND\xaeB\x60\x82"


def _extension(raw):
    if raw.startswith(b"\xff\xd8\xff") and raw.endswith(b"\xff\xd9"):
        return "jpg"
    if raw.startswith(_PNG_START) and raw.endswith(_PNG_END):
        return "png"
    raise ValueError("需要完整的 JPEG 或 PNG 图片")


def _check_dimensions(width, height):
    if min(width, height) < 1080 or max(width, height) < 1920 or width * height > 40_000_000:
        raise ValueError("原图尺寸超出范围")


def _image_bytes(data, expected=None):
    if not isinstance(data, str) or len(data) > _MAX_BYTES * 4 // 3 + len(_JPEG_PREFIX):
        raise ValueError("请使用不超过 12 MiB 的 JPEG 或 PNG 图片")
    prefix = next((p for p in (_JPEG_PREFIX, _PNG_PREFIX) if data.startswith(p)), "")
    encoded = data.removeprefix(prefix)
    if len(encoded) > _MAX_BYTES * 4 // 3:
        raise ValueError("图片超过 12 MiB")
    try:
        raw = base64.b64decode(encoded, validate=True)
    except (ValueError, binascii.Error) as exc:
        raise ValueError("图片编码无效") from exc
    ext = _extension(raw)
    if expected and ext != expected or prefix and prefix != (_PNG_PREFIX if ext == "png" else _JPEG_PREFIX):
        raise ValueError("图片类型与内容不一致")
    if ext == "png":
        # Bound PNG dimensions before GDI+ allocates a pixel buffer.
        _check_dimensions(int.from_bytes(raw[16:20], "big"), int.from_bytes(raw[20:24], "big"))
        _validate_image(encoded, ext)
    else:
        _validate_jpeg(encoded)
    return raw


def _jpeg_bytes(data):
    return _image_bytes(data, expected="jpg")


def _validate_jpeg(encoded):
    _validate_image(encoded, "jpg")


def _validate_image(encoded, ext):
    # Use the GDI+ decoder already available in pywebview's WinForms host.
    # Validate the contents but preserve the original JPEG bytes on disk.
    from System import Convert
    from System.Drawing import Image
    from System.Drawing.Imaging import ImageFormat
    from System.IO import MemoryStream

    stream = MemoryStream(Convert.FromBase64String(encoded), False)
    try:
        image = Image.FromStream(stream, False, True)
        try:
            expected = ImageFormat.Png if ext == "png" else ImageFormat.Jpeg
            if not image.RawFormat.Guid.Equals(expected.Guid):
                raise ValueError("图片格式与解码结果不一致")
            _check_dimensions(int(image.Width), int(image.Height))
        finally:
            image.Dispose()
    finally:
        stream.Dispose()


def _suggestion(filename, ext="jpg"):
    # The web page supplies only a suggested basename. Never use it as an output path.
    name = re.sub(r'[\\/:*?"<>|\x00-\x1f\u202a-\u202e\u2066-\u2069]', '_', str(filename or ''))
    stem = re.sub(r'(?i)\.(?:jpe?g|png)$', '', name)[:80].strip(' .')
    return 'Attune-' + (stem.removeprefix('Attune-') or 'Wallpaper') + '.' + ext


def _choose(form, filename, desktop, ext="jpg"):
    # pywebview calls exposed functions on a worker. Its WinForms UI thread is STA.
    from System import Action
    from System.Windows.Forms import (DialogResult, MessageBox, MessageBoxButtons,
                                      MessageBoxDefaultButton, MessageBoxIcon, SaveFileDialog)

    result = None

    def show():
        nonlocal result
        if desktop:
            answer = MessageBox.Show(
                form, "要将这张图片设为 Windows 桌面壁纸吗？", "Attune · 知音",
                MessageBoxButtons.YesNo, MessageBoxIcon.Question, MessageBoxDefaultButton.Button2,
            )
            result = answer == DialogResult.Yes
            return

        dialog = SaveFileDialog()
        try:
            dialog.Title = "保存知音壁纸"
            dialog.Filter = ("PNG 图片 (*.png)|*.png" if ext == "png"
                             else "JPEG 图片 (*.jpg;*.jpeg)|*.jpg;*.jpeg")
            dialog.DefaultExt = ext
            dialog.AddExtension = dialog.OverwritePrompt = dialog.RestoreDirectory = True
            dialog.FileName = _suggestion(filename, ext)
            if dialog.ShowDialog(form) == DialogResult.OK:
                result = Path(str(dialog.FileName))
        finally:
            dialog.Dispose()

    form.Invoke(Action(show))
    return result


def _write(path, raw):
    allowed = {".png"} if _extension(raw) == "png" else {".jpg", ".jpeg"}
    if path.suffix.lower() not in allowed or ":" in path.name:
        raise ValueError("文件扩展名须与图片格式一致")
    # Do not truncate a user-selected file if writing the image fails.
    output = tempfile.NamedTemporaryFile(dir=path.parent, delete=False)
    staged = Path(output.name)
    try:
        with output:
            output.write(raw)
        os.replace(staged, path)
    finally:
        staged.unlink(missing_ok=True)


def _set_desktop(raw):
    from ctypes import wintypes

    directory = Path(os.environ["LOCALAPPDATA"]) / "Attune" / "Wallpapers"
    directory.mkdir(parents=True, exist_ok=True)
    # Windows keeps referring to this path after the one-file application exits.
    target = directory / (hashlib.sha256(raw).hexdigest() + "." + _extension(raw))
    _write(target, raw)
    set_background = ctypes.WinDLL("user32", use_last_error=True).SystemParametersInfoW
    set_background.argtypes = (wintypes.UINT, wintypes.UINT, wintypes.LPCWSTR, wintypes.UINT)
    set_background.restype = wintypes.BOOL
    # SPI_SETDESKWALLPAPER, SPIF_UPDATEINIFILE | SPIF_SENDCHANGE
    if not set_background(0x0014, 0, str(target), 0x01 | 0x02):
        raise ctypes.WinError(ctypes.get_last_error())


def register_wallpaper(window, home_url):
    """Expose exactly one function after the native navigation guard is installed."""
    home = urlsplit(home_url)
    if home.scheme != "http" or home.hostname != "127.0.0.1" or home.port is None:
        return
    busy = threading.Lock()

    def same_origin(url):
        try:
            current = urlsplit(str(url))
            return (current.scheme, current.netloc) == (home.scheme, home.netloc)
        except ValueError:
            return False

    def check_page():
        current = window.get_current_url()
        if not same_origin(current) or urlsplit(str(current)).path != home.path:
            raise PermissionError("只有本机知音窗口可以使用壁纸功能")

    def wallpaper(base64Data, filename, desktop):
        check_page()
        if type(desktop) is not bool or not isinstance(filename, str):
            raise ValueError("壁纸参数无效")
        if not busy.acquire(blocking=False):
            raise RuntimeError("请先完成上一次壁纸操作")
        try:
            raw = _image_bytes(base64Data)
            check_page()
            selection = _choose(window.native, filename, desktop, _extension(raw))
            if not selection:
                return False
            check_page()
            if desktop:
                _set_desktop(raw)
            else:
                _write(selection, raw)
            return True
        finally:
            busy.release()

    def guard_navigation(_sender, event):
        # Allow same-origin attachment downloads and prevent remote top-level documents.
        if not same_origin(event.Uri):
            event.Cancel = True

    def connect():
        view = getattr(window.native, "webview", None)
        if view is not None and hasattr(view, "NavigationStarting"):
            view.NavigationStarting += guard_navigation
            window.expose(wallpaper)

    window.events.before_show += connect
