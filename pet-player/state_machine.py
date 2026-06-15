"""Finite state machine for desktop pet -- idle -> sleep -> alert -> idle."""

from __future__ import annotations
from typing import Callable


class StateMachine:
    STATES = frozenset({"idle", "sleep", "alert"})

    def __init__(self, initial: str = "idle") -> None:
        assert initial in self.STATES
        self._state: str = initial
        self._listeners: list[Callable[[str, str], None]] = []

    @property
    def state(self) -> str:
        return self._state

    def on_transition(self, callback: Callable[[str, str], None]) -> None:
        self._listeners.append(callback)

    def transition(self, new_state: str) -> None:
        if new_state not in self.STATES:
            return
        if new_state != self._state:
            old = self._state
            self._state = new_state
            for cb in self._listeners:
                cb(old, new_state)

    def to_idle(self) -> None:
        self.transition("idle")

    def to_sleep(self) -> None:
        self.transition("sleep")

    def to_alert(self) -> None:
        self.transition("alert")
