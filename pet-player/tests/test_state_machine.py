"""Unit tests for the desktop pet state machine."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from state_machine import StateMachine  # noqa: E402


class TestStateMachine(unittest.TestCase):
    def test_initial_state(self):
        fsm = StateMachine("idle")
        self.assertEqual(fsm.state, "idle")

    def test_initial_state_sleep(self):
        fsm = StateMachine("sleep")
        self.assertEqual(fsm.state, "sleep")

    def test_idle_to_sleep(self):
        fsm = StateMachine("idle")
        fsm.to_sleep()
        self.assertEqual(fsm.state, "sleep")

    def test_sleep_to_alert(self):
        fsm = StateMachine("sleep")
        fsm.to_alert()
        self.assertEqual(fsm.state, "alert")

    def test_alert_to_idle(self):
        fsm = StateMachine("alert")
        fsm.to_idle()
        self.assertEqual(fsm.state, "idle")

    def test_full_cycle(self):
        fsm = StateMachine("idle")
        fsm.to_sleep()
        fsm.to_alert()
        fsm.to_idle()
        self.assertEqual(fsm.state, "idle")

    def test_same_state_noop(self):
        fsm = StateMachine("idle")
        fsm.to_idle()
        self.assertEqual(fsm.state, "idle")

    def test_callback_fired(self):
        fsm = StateMachine("idle")
        log: list[tuple[str, str]] = []
        fsm.on_transition(lambda o, n: log.append((o, n)))
        fsm.to_sleep()
        fsm.to_alert()
        self.assertEqual(len(log), 2)
        self.assertEqual(log, [("idle", "sleep"), ("sleep", "alert")])

    def test_no_callback_for_same_state(self):
        fsm = StateMachine("idle")
        log: list[tuple[str, str]] = []
        fsm.on_transition(lambda o, n: log.append((o, n)))
        fsm.to_idle()
        self.assertEqual(len(log), 0)

    def test_multiple_callbacks(self):
        fsm = StateMachine("idle")
        log1: list[str] = []
        log2: list[str] = []
        fsm.on_transition(lambda o, n: log1.append(n))
        fsm.on_transition(lambda o, n: log2.append(n))
        fsm.to_sleep()
        self.assertEqual(log1, ["sleep"])
        self.assertEqual(log2, ["sleep"])

    def test_invalid_transition_ignored(self):
        fsm = StateMachine("idle")
        fsm.transition("nonexistent")
        self.assertEqual(fsm.state, "idle")


if __name__ == "__main__":
    unittest.main()
