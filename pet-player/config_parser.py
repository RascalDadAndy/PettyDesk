"""Pet package loader -- loads pet.zip and parses config.json."""

from __future__ import annotations

import json
import os
import random
import shutil
import string
import subprocess
import zipfile
from pathlib import Path
from typing import Any, Optional


def _default_config() -> dict[str, Any]:
    return {
        "name": "Unknown Pet",
        "version": "1.0",
        "author": "",
        "transparent_color": "#FF00FF",
        "states": {
            "idle": {"animation": "idle.gif", "frame_interval_ms": 150},
            "sleep": {"animation": "sleep.gif", "frame_interval_ms": 350},
            "alert": {"animation": "alert.gif", "frame_interval_ms": 60},
        },
        "interaction": {
            "drag_enabled": True,
            "idle_timeout_ms": 10_000,
            "alert_duration_ms": 3_000,
        },
    }


def _cache_dir() -> Path:
    return Path(__file__).resolve().parent / ".pet_cache"


def _make_temp_dir(base: Path) -> Path:
    base.mkdir(parents=True, exist_ok=True)
    suffix = "".join(random.choices(string.ascii_lowercase + string.digits, k=8))
    path = base / f"pet_{suffix}"
    path.mkdir(parents=True, exist_ok=True)
    return path


def _force_rmtree(path: Path) -> None:
    if not path.exists():
        return
    shutil.rmtree(str(path), ignore_errors=True)
    if path.exists():
        subprocess.run(
            ["cmd", "/c", "rmdir", "/s", "/q", str(path)],
            capture_output=True,
        )


class PetPackage:
    """Loads and manages a pet.zip package."""

    def __init__(self, zip_path: Optional[str] = None) -> None:
        self.config: dict[str, Any] = _default_config()
        self._extract_dir: Optional[Path] = None
        if zip_path:
            self.load(zip_path)

    def load(self, zip_path: str) -> None:
        self.cleanup()
        self._extract_dir = _make_temp_dir(_cache_dir())

        resolved_base = self._extract_dir.resolve()
        with zipfile.ZipFile(zip_path, "r") as zf:
            for info in zf.infolist():
                target = (resolved_base / info.filename).resolve()
                if not str(target).startswith(str(resolved_base)):
                    raise ValueError(f"Illegal zip path: {info.filename}")
                zf.extract(info, str(resolved_base))

        config_path = resolved_base / "config.json"
        if config_path.exists():
            raw = json.loads(config_path.read_text(encoding="utf-8"))
            self._deep_merge(self.config, raw)

    def animation_path(self, state_name: str) -> Optional[Path]:
        if self._extract_dir is None:
            return None
        states = self.config.get("states", {})
        state_cfg = states.get(state_name)
        if not state_cfg:
            return None
        anim_file = state_cfg.get("animation")
        if not anim_file:
            return None
        candidate = self._extract_dir / anim_file
        return candidate if candidate.exists() else None

    def state_config(self, state_name: str) -> dict:
        states = self.config.get("states", {})
        cfg = states.get(state_name)
        if not cfg:
            cfg = {}
        return cfg

    def cleanup(self) -> None:
        if self._extract_dir:
            _force_rmtree(self._extract_dir)
            self._extract_dir = None

    def __del__(self) -> None:
        if self._extract_dir:
            shutil.rmtree(str(self._extract_dir), ignore_errors=True)
            self._extract_dir = None

    @staticmethod
    def _deep_merge(base: dict, overrides: dict) -> None:
        for key, val in overrides.items():
            if key in base and isinstance(base[key], dict) and isinstance(val, dict):
                PetPackage._deep_merge(base[key], val)
            else:
                base[key] = val
