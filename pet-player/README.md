# pet-player/README.md
# Desktop Pet Player

> **⚠️ Windows only** — This application uses Windows-specific APIs
> (`WS_EX_TOOLWINDOW`, `Shell_NotifyIconW` via ctypes/Win32). macOS and
> Linux are not supported.

A lightweight desktop pet application for Windows, built with Python,
tkinter, Pillow, and the Windows API (ctypes).

## Features

- **Transparent window** — Borderless, always on top, hidden from taskbar
- **GIF animation** — State-based hot-switching with per-frame timing
- **State machine** — idle → sleep (after idle timeout) → alert (on hover) → idle
- **Mouse interaction** — Drag to move, right-click context menu, system tray icon
- **Pet packages** — Load pet.zip with `config.json` and per-state GIFs
- **Plugin hooks** — Extensible via event callbacks (`on_state_change`, `on_interact`, etc.)
- **Single-file exe** — Build with PyInstaller (see build.py)

## Quick Start

```powershell
cd pet-player
pip install -r requirements.txt
python main.py
```

On first run, a sample pet (Bouncy Buddy) is auto-generated.

## Usage

```
python main.py [path/to/pet.zip]
```

### Controls

| Action | Result |
|--------|--------|
| Left-drag | Move the pet window |
| Mouse hover over pet | Trigger alert state |
| Right-click on pet | Open context menu |
| Tray icon double-click | Show / bring to front |
| Tray icon right-click | Context menu |
| Tray menu "Exit" | Quit application |

## Dependencies

### Runtime (required)
| Package | Purpose |
|---------|---------|
| `Pillow >= 10.0` | GIF loading, frame extraction, image conversion |
| `tkinter` | Built-in with Python — windowing, event loop |
| `ctypes` | Built-in with Python — Win32 API calls |

### Build (optional, for PyInstaller)
| Package | Purpose |
|---------|---------|
| `pyinstaller` | Package into a standalone .exe |

## Pet Package Format

A pet.zip contains:

```
pet.zip
  config.json        Pet metadata and state configuration
  idle.gif           Idle animation (looping GIF)
  sleep.gif          Sleeping animation (looping GIF)
  alert.gif          Alert / excited animation (looping GIF)
```

### config.json Schema

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `name` | string | no | "Unknown Pet" | Display name shown in tray tooltip |
| `version` | string | no | "1.0" | Pet package version |
| `author` | string | no | "" | Creator name |
| `states.idle.animation` | string | yes | "idle.gif" | Filename for idle animation |
| `states.idle.frame_interval_ms` | number | no | 150 | Milliseconds between idle frames |
| `states.sleep.animation` | string | yes | "sleep.gif" | Filename for sleep animation |
| `states.sleep.frame_interval_ms` | number | no | 350 | Milliseconds between sleep frames |
| `states.alert.animation` | string | yes | "alert.gif" | Filename for alert animation |
| `states.alert.frame_interval_ms` | number | no | 60 | Milliseconds between alert frames |
| `interaction.drag_enabled` | boolean | no | true | Whether drag-to-move is enabled |
| `interaction.idle_timeout_ms` | number | no | 10000 | Idle time before transitioning to sleep |
| `interaction.alert_duration_ms` | number | no | 3000 | Time in alert state before returning to idle |

### Example config.json

```json
{
  "name": "Bouncy Buddy",
  "version": "1.0",
  "author": "Multica Pet Studio",
  "states": {
    "idle":  { "animation": "idle.gif",  "frame_interval_ms": 120 },
    "sleep": { "animation": "sleep.gif", "frame_interval_ms": 300 },
    "alert": { "animation": "alert.gif", "frame_interval_ms": 50  }
  },
  "interaction": {
    "drag_enabled": true,
    "idle_timeout_ms": 8000,
    "alert_duration_ms": 2500
  }
}
```

## Plugin Hooks

The player exposes hooks for external extension:

```python
player = PetPlayer("my_pet.zip")

# Register plugin callbacks
player.on("state_change", lambda old, new: print(f"{old} -> {new}"))
player.on("hover", lambda: print("Mouse over pet!"))
player.on("idle_timeout", lambda: print("Going to sleep..."))
player.on("alert_end", lambda: print("Alert finished"))

player.run()
```

Available events: `state_change`, `hover`, `idle_timeout`, `alert_end`,
`drag_start`, `drag_end`, `right_click`, `quit`.

## Build Standalone Exe

```powershell
pip install pyinstaller
python build.py
```

Output: `dist/DesktopPet.exe`

## Project Structure

```
pet-player/
  main.py              Entry point
  pet_player.py        Main orchestrator (state machine + window + tray)
  config_parser.py     Pet.zip loader and config.json parser
  state_machine.py     idle -> sleep -> alert -> idle FSM
  gif_renderer.py      GIF frame loader and renderer
  pet_window.py        Transparent frameless tkinter window
  tray_manager.py      Windows system tray icon via ctypes
  sample_pet.py        Sample pet GIF generator
  build.py             PyInstaller packaging script
  sample_pet.zip       Auto-generated sample pet package
  requirements.txt     Python dependencies
  tests/               Unit tests
  README.md            This file
```

## Running Tests

```powershell
python -m pytest tests/
# or
python -m unittest discover tests/
```
