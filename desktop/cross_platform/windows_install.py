"""Per-user installation and desktop shortcut for the one-file Windows build."""

import filecmp
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

import pythoncom
from win32com.shell import shell, shellcon


def _folder(folder_id):
    # Ask the Shell for the actual Desktop, including OneDrive and redirected folders.
    return Path(shell.SHGetFolderPath(0, folder_id, 0, 0))


def _exe_version(path):
    import win32api

    info = win32api.GetFileVersionInfo(str(path), "\\")
    if win32api.GetFileVersionInfo(str(path), r"\StringFileInfo\040904B0\OriginalFilename") != "Attune.exe":
        raise FileExistsError(f"不是知音安装文件，已保留 {path}")
    return info["FileVersionMS"], info["FileVersionLS"]


def _install_copy(source, directory):
    directory.mkdir(parents=True, exist_ok=True)
    target = directory / "Attune.exe"
    if source == target:
        return target
    if target.exists():
        if filecmp.cmp(source, target, shallow=False):
            return target
        # Do not replace another application, or downgrade when an old ZIP is opened.
        if _exe_version(target) > _exe_version(source):
            raise FileExistsError("本机已安装更高版本，请从桌面快捷方式打开。")

    # The app may have been started from a ZIP viewer's temporary directory.
    # Stage on the same filesystem, so an interrupted copy never breaks a working link.
    with tempfile.NamedTemporaryFile(dir=directory, suffix=".tmp", delete=False) as temp:
        staged = Path(temp.name)
    try:
        shutil.copyfile(source, staged)
        os.replace(staged, target)
    finally:
        staged.unlink(missing_ok=True)
    return target


def _shell_link():
    return pythoncom.CoCreateInstance(
        shell.CLSID_ShellLink, None, pythoncom.CLSCTX_INPROC_SERVER, shell.IID_IShellLink
    )


def _link_target(path):
    shortcut = _shell_link()
    shortcut.QueryInterface(pythoncom.IID_IPersistFile).Load(str(path))
    return Path(shortcut.GetPath(0)[0])


def _ensure_shortcut(target, desktop):
    for name in ("Attune.lnk", "Attune · 知音.lnk"):
        path = desktop / name
        if path.exists():
            try:
                if _link_target(path) == target:
                    return path
            except pythoncom.com_error:
                pass
            continue  # Leave unrelated shortcuts alone.
        shortcut = _shell_link()
        shortcut.SetPath(str(target))
        shortcut.SetWorkingDirectory(str(target.parent))
        shortcut.SetIconLocation(str(target), 0)
        shortcut.SetDescription("Attune · 知音")
        shortcut.QueryInterface(pythoncom.IID_IPersistFile).Save(str(path), True)
        return path
    raise FileExistsError("桌面上已有同名快捷方式，已保留原文件。")


def _launch(target, *args, **env):
    # The launcher and installed copy cannot share the bootloader's _MEIPASS.
    return subprocess.Popen([str(target), *args], cwd=target.parent,
                            env={**os.environ, **env, "PYINSTALLER_RESET_ENVIRONMENT": "1"})


def launch_installed_copy():
    source = Path(sys.executable).resolve()
    directory = _folder(shellcon.CSIDL_LOCAL_APPDATA) / "Programs" / "Attune"
    target = _install_copy(source, directory.resolve())
    if source == target:
        return False
    _launch(target)
    return True


def create_desktop_shortcut():
    _ensure_shortcut(Path(sys.executable).resolve(), _folder(shellcon.CSIDL_DESKTOPDIRECTORY))


def smoke_test(root):
    # Never touch the real Programs or Desktop folders in the release build job.
    source = Path(sys.executable)
    _exe_version(source)
    target = _install_copy(source, root / "测试 Programs" / "Attune")
    desktop = root / "测试 Desktop"
    desktop.mkdir()
    link = _ensure_shortcut(target, desktop)
    if _link_target(link) != target or _ensure_shortcut(target, desktop) != link:
        raise RuntimeError("Desktop shortcut did not resolve to the installed executable")
    if not filecmp.cmp(source, target, shallow=False):
        raise RuntimeError("Installed executable differs from the release executable")
    # Reopen the link's real target and verify its own extracted backend and DLLs.
    log = root / "installed.log"
    child = _launch(_link_target(link), "--smoke-test", "--installed-check", ATTUNE_SMOKE_LOG=str(log))
    try:
        status = child.wait(timeout=75)
    except subprocess.TimeoutExpired:
        child.kill()
        child.wait()
        raise
    report = log.read_text(encoding="utf-8") if log.exists() else "Missing startup report"
    if status != 0 or report != "Attune desktop package smoke test passed":
        raise RuntimeError(f"Installed target failed ({status}): {report}")
