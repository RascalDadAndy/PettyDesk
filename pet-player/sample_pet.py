# pet-player/sample_pet.py
from __future__ import annotations
import zipfile
import json
import io
import math
from pathlib import Path
from PIL import Image, ImageDraw


def _make_idle(size: int = 80, frames: int = 10) -> list[Image.Image]:
    out = []
    for i in range(frames):
        t = i / frames * math.pi * 2
        scale = 0.85 + 0.15 * (math.sin(t) * 0.5 + 0.5)
        r = int(size // 2 * scale)
        cx, cy = size // 2, size // 2

        img = Image.new("RGBA", (size, size), (255, 0, 255, 0))
        draw = ImageDraw.Draw(img)
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 200, 50, 255))

        eye_r = max(2, r // 6)
        eye_y = cy - r // 3
        draw.ellipse([cx - r // 3 - eye_r, eye_y - eye_r,
                      cx - r // 3 + eye_r, eye_y + eye_r], fill=(0, 0, 0, 255))
        draw.ellipse([cx + r // 3 - eye_r, eye_y - eye_r,
                      cx + r // 3 + eye_r, eye_y + eye_r], fill=(0, 0, 0, 255))

        # smile
        draw.arc([cx - r // 3, cy, cx + r // 3, cy + r // 2],
                 0, 180, fill=(0, 0, 0, 255), width=2)
        out.append(img)
    return out


def _make_sleep(size: int = 80, frames: int = 8) -> list[Image.Image]:
    out = []
    for i in range(frames):
        img = Image.new("RGBA", (size, size), (255, 0, 255, 0))
        draw = ImageDraw.Draw(img)

        m = size // 6
        h, w = size - 2 * m, size * 2 // 3
        x0, x1 = m, size - m
        y0, y1 = size // 3, size - m
        draw.rounded_rectangle([x0, y0, x1, y1], radius=8, fill=(100, 150, 255, 255))

        eye_y = (y0 + y1) // 2
        draw.line([x0 + 10, eye_y, x0 + 22, eye_y], fill=(0, 0, 0, 255), width=2)
        draw.line([x1 - 22, eye_y, x1 - 10, eye_y], fill=(0, 0, 0, 255), width=2)

        z_size = (i % 4) * 2
        draw.text((x1 - 20, y0 + 4 - z_size), "z", fill=(200, 220, 255, 255))
        out.append(img)
    return out


def _make_alert(size: int = 100, frames: int = 8) -> list[Image.Image]:
    out = []
    for i in range(frames):
        extra = int(6 * math.sin(i / frames * math.pi * 2))
        s = size + extra
        cx, cy = size // 2, size // 2

        img = Image.new("RGBA", (size, size), (255, 0, 255, 0))
        draw = ImageDraw.Draw(img)
        draw.ellipse([cx - s // 2, cy - s // 2,
                      cx + s // 2, cy + s // 2], fill=(255, 80, 50, 255))

        eye_r = 3 + extra // 4
        eye_y = cy - s // 6
        for ex in [cx - s // 4, cx + s // 4]:
            draw.ellipse([ex - eye_r, eye_y - eye_r,
                          ex + eye_r, eye_y + eye_r], fill=(255, 255, 255, 255))
            draw.ellipse([ex - eye_r // 2, eye_y - eye_r // 2,
                          ex + eye_r // 2, eye_y + eye_r // 2], fill=(0, 0, 0, 255))

        draw.ellipse([cx - s // 6, cy + s // 8,
                      cx + s // 6, cy + s // 8 + 8], fill=(80, 0, 0, 255))
        out.append(img)
    return out


def _make_gif(frames: list[Image.Image], duration: int) -> io.BytesIO:
    buf = io.BytesIO()
    if frames:
        frames[0].save(
            buf, format="GIF", save_all=True,
            append_images=frames[1:],
            duration=duration, loop=0,
            disposal=2, transparency=0,
        )
    buf.seek(0)
    return buf


def generate_sample(output_path: str | Path) -> None:
    output_path = Path(output_path)
    size = 80
    idle_frames = _make_idle(size, 10)
    sleep_frames = _make_sleep(size, 8)
    alert_frames = _make_alert(int(size * 1.3), 8)

    config = {
        "name": "Bouncy Buddy",
        "version": "1.0",
        "author": "Multica Pet Studio",
        "states": {
            "idle": {"animation": "idle.gif", "frame_interval_ms": 120},
            "sleep": {"animation": "sleep.gif", "frame_interval_ms": 300},
            "alert": {"animation": "alert.gif", "frame_interval_ms": 50},
        },
        "interaction": {
            "drag_enabled": True,
            "idle_timeout_ms": 8_000,
            "alert_duration_ms": 2_500,
        },
    }

    with zipfile.ZipFile(str(output_path), "w", zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("config.json", json.dumps(config, ensure_ascii=False, indent=2))
        for name, frames, dur in [
            ("idle.gif", idle_frames, 120),
            ("sleep.gif", sleep_frames, 300),
            ("alert.gif", alert_frames, 50),
        ]:
            buf = _make_gif(frames, dur)
            zf.writestr(name, buf.getvalue())

    size_kb = output_path.stat().st_size / 1024
    print(f"Sample pet package created: {output_path} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    generate_sample(Path(__file__).parent / "sample_pet.zip")
