from __future__ import annotations

from typing import Callable, Optional
from ctypes import windll
import tkinter as tk

from gif_renderer import GifRenderer

GWL_EXSTYLE = -20
WS_EX_TOOLWINDOW = 0x00000080
WS_EX_NOACTIVATE = 0x08000000
DEFAULT_TRANSPARENT_COLOR = "#FF00FF"


class PetWindow:
    def __init__(self, width: int = 96, height: int = 96):
        self._transparent_color = DEFAULT_TRANSPARENT_COLOR
        self._root = tk.Tk()
        self._root.title("Desktop Pet")
        self._root.overrideredirect(True)
        self._root.configure(bg=self._transparent_color)
        self._root.wm_attributes("-transparentcolor", self._transparent_color)
        self._root.wm_attributes("-topmost", True)
        self._root.resizable(False, False)
        self._root.geometry(f"{width}x{height}")

        self._width = width
        self._height = height
        self._renderer = GifRenderer()
        self._anim_id: Optional[str] = None
        self._drag_data = {"x": 0, "y": 0, "dragging": False}

        self._hover_cb: Optional[Callable] = None
        self._right_cb: Optional[Callable] = None
        self._drag_start_cb: Optional[Callable] = None
        self._drag_end_cb: Optional[Callable] = None

        self._canvas = tk.Canvas(
            self._root,
            width=width, height=height,
            bg=self._transparent_color,
            bd=0, highlightthickness=0,
        )
        self._canvas.pack()
        self._img_id = self._canvas.create_image(
            width // 2, height // 2, anchor="center", image=None,
        )

        self._setup_win32()
        self._setup_events()

    @property
    def root(self) -> tk.Tk:
        return self._root

    @property
    def renderer(self) -> GifRenderer:
        return self._renderer

    @property
    def transparent_color(self) -> str:
        return self._transparent_color

    def set_transparent_color(self, color: str) -> None:
        self._transparent_color = color
        self._root.configure(bg=color)
        self._canvas.configure(bg=color)
        self._root.wm_attributes("-transparentcolor", color)

    @property
    def hwnd(self) -> int:
        return windll.user32.GetAncestor(self._root.winfo_id(), 2)

    def _setup_win32(self) -> None:
        hwnd = self.hwnd
        style = windll.user32.GetWindowLongW(hwnd, GWL_EXSTYLE)
        style |= WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE
        windll.user32.SetWindowLongW(hwnd, GWL_EXSTYLE, style)

    def _setup_events(self) -> None:
        self._canvas.bind("<Button-1>", self._on_drag_start)
        self._canvas.bind("<B1-Motion>", self._on_drag_move)
        self._canvas.bind("<ButtonRelease-1>", self._on_drag_end)
        self._canvas.bind("<Enter>", self._on_mouse_enter)
        self._root.bind("<Button-3>", self._on_right_click)

    # drag
    def set_drag_start_callback(self, cb: Callable) -> None:
        self._drag_start_cb = cb

    def set_drag_end_callback(self, cb: Callable) -> None:
        self._drag_end_cb = cb

    def _on_drag_start(self, event: tk.Event) -> None:
        self._drag_data["x"] = event.x_root
        self._drag_data["y"] = event.y_root
        self._drag_data["dragging"] = True
        if self._drag_start_cb:
            self._drag_start_cb()

    def _on_drag_move(self, event: tk.Event) -> None:
        dx = event.x_root - self._drag_data["x"]
        dy = event.y_root - self._drag_data["y"]
        x = self._root.winfo_x() + dx
        y = self._root.winfo_y() + dy
        self._root.geometry(f"+{x}+{y}")
        self._drag_data["x"] = event.x_root
        self._drag_data["y"] = event.y_root

    def _on_drag_end(self, event: tk.Event) -> None:
        self._drag_data["dragging"] = False
        if self._drag_end_cb:
            self._drag_end_cb()

    def _on_mouse_enter(self, event: tk.Event) -> None:
        if self._hover_cb:
            self._hover_cb()

    def _on_right_click(self, event: tk.Event) -> None:
        if self._right_cb:
            self._right_cb()

    # animation
    def load_animation(self, path: str | None) -> bool:
        if not path:
            return False
        return self._renderer.load(path)

    def play(self) -> None:
        if self._anim_id:
            self._root.after_cancel(self._anim_id)
            self._anim_id = None
        self._renderer.reset()

        # Show frame 0 immediately (fixes first-frame skip)
        img = self._renderer.current
        if img:
            self._canvas.itemconfigure(self._img_id, image=img)
            self._canvas.image = img

        self._anim_id = self._root.after(
            self._renderer.current_delay, self._update_frame
        )

    def stop(self) -> None:
        if self._anim_id:
            self._root.after_cancel(self._anim_id)
            self._anim_id = None

    def _update_frame(self) -> None:
        img = self._renderer.next_frame()
        if img:
            self._canvas.itemconfigure(self._img_id, image=img)
            self._canvas.image = img

            w, h = img.width(), img.height()
            if w != self._width or h != self._height:
                self._width = w
                self._height = h
                self._root.geometry(f"{w}x{h}")
                self._canvas.configure(width=w, height=h)
                self._canvas.coords(self._img_id, w // 2, h // 2)

        self._anim_id = self._root.after(
            self._renderer.current_delay, self._update_frame
        )

    def set_right_click_callback(self, cb: Callable) -> None:
        self._right_cb = cb

    def set_hover_callback(self, cb: Callable) -> None:
        self._hover_cb = cb

    def mainloop(self) -> None:
        self._root.mainloop()

    def quit(self) -> None:
        self._root.quit()
        self._root.destroy()
