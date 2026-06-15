from __future__ import annotations

import os
from ctypes import Structure, WINFUNCTYPE, byref, c_int, sizeof, windll
from ctypes import wintypes
from typing import Callable, Optional

WM_USER = 0x0400
WM_COMMAND = 0x0111
WM_RBUTTONUP = 0x0205
WM_LBUTTONDBLCLK = 0x0203
NIM_ADD, NIM_DELETE = 0, 2
NIF_MESSAGE, NIF_ICON, NIF_TIP = 0x01, 0x02, 0x04
ID_TRAY = 1
ID_SHOW = 1001
ID_EXIT = 1002

WNDPROCFN = WINFUNCTYPE(
    wintypes.LONG,
    wintypes.HWND, wintypes.UINT, wintypes.WPARAM, wintypes.LPARAM,
)


class NIDATA(Structure):
    _fields_ = [
        ("cbSize", wintypes.DWORD),
        ("hWnd", wintypes.HWND),
        ("uID", wintypes.UINT),
        ("uFlags", wintypes.UINT),
        ("uCallbackMessage", wintypes.UINT),
        ("hIcon", wintypes.HANDLE),
        ("szTip", wintypes.WCHAR * 128),
    ]


class WNDCLASSEXW(Structure):
    _fields_ = [
        ("cbSize", wintypes.UINT),
        ("style", wintypes.UINT),
        ("lpfnWndProc", WNDPROCFN),
        ("cbClsExtra", c_int),
        ("cbWndExtra", c_int),
        ("hInstance", wintypes.HINSTANCE),
        ("hIcon", wintypes.HICON),
        ("hCursor", wintypes.HCURSOR),
        ("hbrBackground", wintypes.HBRUSH),
        ("lpszMenuName", wintypes.LPCWSTR),
        ("lpszClassName", wintypes.LPCWSTR),
        ("hIconSm", wintypes.HICON),
    ]


class TrayManager:
    _instance_counter: int = 0

    def __init__(self, tooltip: str = "Desktop Pet") -> None:
        self._tip = tooltip
        self._hwnd: Optional[int] = None
        self._nid: Optional[NIDATA] = None
        self._callbacks: dict[int, Callable] = {}

        TrayManager._instance_counter += 1
        suffix = f"_{os.getpid()}_{TrayManager._instance_counter}"
        self._cls = "PetTrayCls" + suffix

        self._pfn = WNDPROCFN(self._wnd_proc)

    def register(self, icon_path: Optional[str] = None) -> bool:
        hinst = windll.kernel32.GetModuleHandleW(None)
        wc = WNDCLASSEXW()
        wc.cbSize = sizeof(WNDCLASSEXW)
        wc.lpfnWndProc = self._pfn
        wc.hInstance = hinst
        wc.lpszClassName = self._cls
        if not windll.user32.RegisterClassExW(byref(wc)):
            return False

        self._hwnd = windll.user32.CreateWindowExW(
            0, self._cls, "TrayW", 0, 0, 0, 0, 0,
            wintypes.HWND(-3), None, hinst, None,
        )
        if not self._hwnd:
            return False

        hicon = windll.user32.LoadIconW(0, 32512)
        self._nid = NIDATA()
        self._nid.cbSize = sizeof(NIDATA)
        self._nid.hWnd = self._hwnd
        self._nid.uID = ID_TRAY
        self._nid.uFlags = NIF_MESSAGE | NIF_ICON | NIF_TIP
        self._nid.uCallbackMessage = WM_USER + 101
        self._nid.hIcon = hicon
        self._nid.szTip = self._tip[:127]
        return bool(windll.shell32.Shell_NotifyIconW(NIM_ADD, byref(self._nid)))

    def unregister(self) -> None:
        if self._nid is not None:
            windll.shell32.Shell_NotifyIconW(NIM_DELETE, byref(self._nid))
            self._nid = None
        if self._hwnd:
            windll.user32.DestroyWindow(self._hwnd)
            self._hwnd = None
        windll.user32.UnregisterClassW(
            self._cls, windll.kernel32.GetModuleHandleW(None)
        )

    def on_menu(self, menu_id: int, cb: Callable) -> None:
        self._callbacks[menu_id] = cb

    def show_menu(self) -> None:
        if not self._hwnd:
            return
        hm = windll.user32.CreatePopupMenu()
        windll.user32.InsertMenuW(hm, 0, 0, ID_SHOW, "Show Pet")
        windll.user32.InsertMenuW(hm, 1, 0x0800, 0, None)
        windll.user32.InsertMenuW(hm, 2, 0, ID_EXIT, "Exit")
        pt = wintypes.POINT()
        windll.user32.GetCursorPos(byref(pt))
        windll.user32.SetForegroundWindow(self._hwnd)
        windll.user32.TrackPopupMenu(hm, 0, pt.x, pt.y, 0, self._hwnd, None)
        windll.user32.PostMessageW(self._hwnd, 0, 0, 0)
        windll.user32.DestroyMenu(hm)

    def _wnd_proc(self, hwnd, msg, wparam, lparam):
        if msg == WM_USER + 101:
            if lparam == WM_RBUTTONUP:
                self.show_menu()
            elif lparam == WM_LBUTTONDBLCLK:
                self._callbacks.get(ID_SHOW, lambda: None)()
        elif msg == WM_COMMAND:
            self._callbacks.get(wparam, lambda: None)()
        return windll.user32.DefWindowProcW(hwnd, msg, wparam, lparam)

    def __del__(self):
        try:
            self.unregister()
        except Exception:
            pass
