from __future__ import annotations
from pathlib import Path
from typing import Optional
from PIL import Image, ImageTk


class GifRenderer:
    def __init__(self, interval_ms: int = 150) -> None:
        self._frames: list[ImageTk.PhotoImage] = []
        self._durations: list[int] = []
        self._idx: int = 0
        self._interval_ms: int = interval_ms

    def load(self, path: str | Path) -> bool:
        # Destroy old frames to prevent memory leaks
        for frame in self._frames:
            try:
                frame.destroy()
            except Exception:
                pass
        self._frames.clear()
        self._durations.clear()
        self._idx = 0

        try:
            img = Image.open(str(path))
        except (FileNotFoundError, OSError):
            return False
        try:
            while True:
                frame_img = img.copy().convert("RGBA")
                tk_img = ImageTk.PhotoImage(frame_img)
                self._frames.append(tk_img)
                delay = img.info.get("duration", self._interval_ms)
                self._durations.append(max(delay, 20))
                img.seek(img.tell() + 1)
        except EOFError:
            pass
        return len(self._frames) > 0

    @property
    def frame_count(self) -> int:
        return len(self._frames)

    @property
    def current(self) -> Optional[ImageTk.PhotoImage]:
        if not self._frames:
            return None
        return self._frames[self._idx]

    @property
    def current_delay(self) -> int:
        if not self._durations:
            return self._interval_ms
        return self._durations[self._idx]

    def next_frame(self) -> Optional[ImageTk.PhotoImage]:
        if not self._frames:
            return None
        self._idx = (self._idx + 1) % len(self._frames)
        return self._frames[self._idx]

    def reset(self) -> None:
        self._idx = 0

    @property
    def loaded(self) -> bool:
        return len(self._frames) > 0
