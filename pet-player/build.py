# pet-player/build.py
from __future__ import annotations
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).parent.resolve()
ENTRY = HERE / "main.py"
NAME = "DesktopPet"


def build() -> None:
    cmd = [
        sys.executable, "-m", "PyInstaller",
        "--onefile",
        "--windowed",
        "--name", NAME,
        "--add-data", f"{HERE / 'sample_pet.zip'};.",
        "--noconfirm",
        "--clean",
        str(ENTRY),
    ]
    print("Running:", " ".join(cmd))
    subprocess.check_call(cmd, cwd=HERE)
    print(f"\nBuild complete: {HERE / 'dist' / NAME}.exe")


if __name__ == "__main__":
    build()
