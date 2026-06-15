from __future__ import annotations

from pathlib import Path
from typing import Any, Callable, Optional

from config_parser import PetPackage
from state_machine import StateMachine
from pet_window import PetWindow, DEFAULT_TRANSPARENT_COLOR
from tray_manager import TrayManager, ID_SHOW, ID_EXIT

_EVENT_MAP = {
    "state_change": "state_change",
    "hover": "hover",
    "idle_timeout": "idle_timeout",
    "alert_end": "alert_end",
    "drag_start": "drag_start",
    "drag_end": "drag_end",
    "right_click": "right_click",
    "quit": "quit",
}


class PetPlayer:
    def __init__(self, pet_zip: Optional[str] = None) -> None:
        self._pkg = PetPackage(pet_zip)
        self._fsm = StateMachine("idle")
        self._win = PetWindow()
        self._tray = TrayManager(self._pkg.config.get("name", "Desktop Pet"))
        self._idle_timer: Optional[str] = None
        self._alert_timer: Optional[str] = None

        # Apply transparent color from config
        color = self._pkg.config.get("transparent_color", DEFAULT_TRANSPARENT_COLOR)
        self._win.set_transparent_color(color)

        # Plugin hooks
        self._hooks: dict[str, list[Callable]] = {}

        self._fsm.on_transition(self._on_state_change)
        self._win.set_hover_callback(self._on_hover)
        self._win.set_right_click_callback(self._on_right_click)
        self._win.set_drag_start_callback(lambda: self._fire("drag_start"))
        self._win.set_drag_end_callback(lambda: self._fire("drag_end"))
        self._tray.on_menu(ID_SHOW, self._show_window)
        self._tray.on_menu(ID_EXIT, self._quit)

    # Plugin hook API

    def on(self, event: str, callback: Callable) -> None:
        if event not in _EVENT_MAP:
            raise ValueError(
                f"Unknown event '{event}'. "
                f"Supported: {', '.join(sorted(_EVENT_MAP))}"
            )
        self._hooks.setdefault(event, []).append(callback)

    def _fire(self, event: str, *args: Any, **kwargs: Any) -> None:
        for cb in self._hooks.get(event, []):
            try:
                cb(*args, **kwargs)
            except Exception:
                pass

    # Lifecycle

    def run(self) -> None:
        self._tray.register()
        self._load_state("idle")
        self._win.play()
        self._reset_idle_timer()
        self._win.mainloop()
        self._cleanup()

    def _cleanup(self) -> None:
        self._pkg.cleanup()
        self._tray.unregister()

    # State machine

    def _reset_idle_timer(self) -> None:
        if self._idle_timer:
            self._win.root.after_cancel(self._idle_timer)
        timeout = self._pkg.config["interaction"]["idle_timeout_ms"]
        self._idle_timer = self._win.root.after(timeout, self._on_idle_timeout)

    def _cancel_alert_timer(self) -> None:
        if self._alert_timer:
            self._win.root.after_cancel(self._alert_timer)
            self._alert_timer = None

    def _on_state_change(self, old: str, new: str) -> None:
        self._fire("state_change", old, new)
        self._load_state(new)

    def _load_state(self, state: str) -> None:
        anim_path = self._pkg.animation_path(state)
        interval_cfg = self._pkg.state_config(state)
        interval = interval_cfg.get("frame_interval_ms", 150)
        self._win.renderer._interval_ms = interval
        if anim_path:
            self._win.load_animation(str(anim_path))
            self._win.play()

    def _on_idle_timeout(self) -> None:
        if self._fsm.state == "idle":
            self._fire("idle_timeout")
            self._fsm.to_sleep()

    def _on_hover(self) -> None:
        self._fire("hover")
        self._cancel_alert_timer()
        self._fsm.to_alert()
        duration = self._pkg.config["interaction"]["alert_duration_ms"]
        self._alert_timer = self._win.root.after(duration, self._on_alert_timeout)

    def _on_alert_timeout(self) -> None:
        self._fire("alert_end")
        self._fsm.to_idle()
        self._reset_idle_timer()

    def _on_right_click(self) -> None:
        self._fire("right_click")
        self._tray.show_menu()

    def _show_window(self) -> None:
        self._win.root.deiconify()
        self._win.root.lift()
        self._win.root.wm_attributes("-topmost", True)

    def _quit(self) -> None:
        self._fire("quit")
        self._win.quit()
