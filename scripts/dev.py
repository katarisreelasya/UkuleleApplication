"""Start the API, the analysis worker and the web page together. Ctrl+C stops all three."""

import os
import shutil
import socket
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def refresh_windows_path() -> None:
    """Pick up tools installed since this terminal was opened."""
    import winreg

    places = [
        (winreg.HKEY_LOCAL_MACHINE, r"SYSTEM\CurrentControlSet\Control\Session Manager\Environment"),
        (winreg.HKEY_CURRENT_USER, "Environment"),
    ]
    for hive, key in places:
        try:
            with winreg.OpenKey(hive, key) as handle:
                value = winreg.QueryValueEx(handle, "Path")[0]
        except OSError:
            continue
        os.environ["PATH"] += os.pathsep + os.path.expandvars(value)


def in_use(port: int) -> bool:
    try:
        socket.create_connection(("localhost", port), timeout=1).close()
    except OSError:
        return False
    return True


def main() -> int:
    if in_use(5173) or in_use(8000):
        print("UkeSync, or something else on port 5173 or 8000, is already running.")
        print("Open http://localhost:5173, or stop it first with Ctrl+C in its own terminal.")
        return 1
    if sys.platform == "win32":
        refresh_windows_path()
    npm = shutil.which("npm.cmd" if sys.platform == "win32" else "npm")
    missing = [n for n, p in (("Node.js", npm), ("FFmpeg", shutil.which("ffmpeg"))) if not p]
    if missing:
        print(f"Missing: {', '.join(missing)}. See README.md.")
        return 1

    if sys.platform == "win32":  # records only what is missing or reworded, and the app works without it
        subprocess.run([sys.executable, "scripts/make_voice.py"], cwd=ROOT)

    # The API starts again by itself when its code changes, so that the web page never asks it for something it lacks
    reload = ["--reload", *(part for folder in ("backend", "audio_engine", "ukulele_engine") for part in ("--reload-dir", folder))]
    commands = {
        "api": [sys.executable, "-m", "uvicorn", "backend.main:app", "--port", "8000", *reload],
        "worker": [sys.executable, "-m", "huey.bin.huey_consumer", "backend.tasks.huey"],
        "web": [npm, "--prefix", "frontend", "run", "dev"],
    }
    running = {name: subprocess.Popen(cmd, cwd=ROOT) for name, cmd in commands.items()}
    try:
        while True:
            for name, process in running.items():
                if process.poll() is not None:
                    print(f"{name} stopped with code {process.returncode}, so stopping the rest.")
                    return 1
            time.sleep(0.5)
    except KeyboardInterrupt:
        return 0
    finally:
        for process in running.values():
            if sys.platform == "win32":  # npm starts children of its own
                subprocess.run(
                    ["taskkill", "/T", "/F", "/PID", str(process.pid)], capture_output=True
                )
            else:
                process.terminate()


if __name__ == "__main__":
    sys.exit(main())
