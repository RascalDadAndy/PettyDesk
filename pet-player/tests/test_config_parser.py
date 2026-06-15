"""Unit tests for the pet package config parser."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from config_parser import PetPackage, _default_config  # noqa: E402


SAMPLE_ZIP = str(Path(__file__).resolve().parent.parent / "sample_pet.zip")


class TestDefaultConfig(unittest.TestCase):
    def test_default_name(self):
        cfg = _default_config()
        self.assertEqual(cfg["name"], "Unknown Pet")

    def test_default_states_present(self):
        cfg = _default_config()
        for s in ("idle", "sleep", "alert"):
            self.assertIn(s, cfg["states"])

    def test_default_interaction(self):
        cfg = _default_config()
        self.assertEqual(cfg["interaction"]["idle_timeout_ms"], 10_000)
        self.assertEqual(cfg["interaction"]["alert_duration_ms"], 3_000)
        self.assertTrue(cfg["interaction"]["drag_enabled"])

    def test_default_transparent_color(self):
        cfg = _default_config()
        self.assertEqual(cfg["transparent_color"], "#FF00FF")


class TestPetPackageLoad(unittest.TestCase):
    def test_load_sample(self):
        pkg = PetPackage(SAMPLE_ZIP)
        try:
            self.assertEqual(pkg.config["name"], "Bouncy Buddy")
            self.assertEqual(pkg.config["version"], "1.0")
        finally:
            pkg.cleanup()

    def test_override_idle_timeout(self):
        pkg = PetPackage(SAMPLE_ZIP)
        try:
            self.assertEqual(pkg.config["interaction"]["idle_timeout_ms"], 8_000)
        finally:
            pkg.cleanup()

    def test_override_alert_duration(self):
        pkg = PetPackage(SAMPLE_ZIP)
        try:
            self.assertEqual(pkg.config["interaction"]["alert_duration_ms"], 2_500)
        finally:
            pkg.cleanup()

    def test_animation_paths_exist(self):
        pkg = PetPackage(SAMPLE_ZIP)
        try:
            for s in ("idle", "sleep", "alert"):
                p = pkg.animation_path(s)
                self.assertIsNotNone(p, f"animation_path({s!r}) returned None")
                self.assertTrue(p.exists(), f"{s} file not found: {p}")
        finally:
            pkg.cleanup()

    def test_state_config(self):
        pkg = PetPackage(SAMPLE_ZIP)
        try:
            idle_cfg = pkg.state_config("idle")
            self.assertEqual(idle_cfg["animation"], "idle.gif")
            self.assertEqual(idle_cfg["frame_interval_ms"], 120)
        finally:
            pkg.cleanup()

    def test_cleanup_removes_dir(self):
        pkg = PetPackage(SAMPLE_ZIP)
        self.assertIsNotNone(pkg._extract_dir)
        self.assertTrue(pkg._extract_dir.exists())
        pkg.cleanup()
        self.assertIsNone(pkg._extract_dir)

    def test_empty_constructor(self):
        pkg = PetPackage()
        self.assertEqual(pkg.config["name"], "Unknown Pet")
        self.assertIsNone(pkg.animation_path("idle"))

    def test_unknown_state_returns_none(self):
        pkg = PetPackage(SAMPLE_ZIP)
        try:
            self.assertIsNone(pkg.animation_path("nonexistent"))
        finally:
            pkg.cleanup()

    def test_unknown_state_config_returns_empty(self):
        pkg = PetPackage(SAMPLE_ZIP)
        try:
            cfg = pkg.state_config("nonexistent")
            self.assertEqual(cfg, {})
        finally:
            pkg.cleanup()

    def test_zip_slip_rejected(self):
        import tempfile, zipfile
        bad_zip = Path(tempfile.gettempdir()) / "bad_pet.zip"
        try:
            with zipfile.ZipFile(str(bad_zip), "w") as zf:
                zf.writestr("../evil.txt", "malicious")
            with self.assertRaises(ValueError):
                PetPackage(str(bad_zip))
        finally:
            bad_zip.unlink(missing_ok=True)


if __name__ == "__main__":
    unittest.main()
