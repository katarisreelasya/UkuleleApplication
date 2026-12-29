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


def code_state() -> dict[Path, float]:
    """When each file the API uses was last changed"""
    files = (f for folder in ("backend", "audio_engine", "ukulele_engine") for f in (ROOT / folder).rglob("*.py"))
    return {f: f.stat().st_mtime for f in files if f.exists()}


def stop(process: subprocess.Popen) -> None:
    if sys.platform == "win32":  # npm starts children of its own
        subprocess.run(["taskkill", "/T", "/F", "/PID", str(process.pid)], capture_output=True)
    else:
        process.terminate()
    process.wait()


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

    commands = {
        "api": [sys.executable, "-m", "uvicorn", "backend.main:app", "--port", "8000"],
        "worker": [sys.executable, "-m", "huey.bin.huey_consumer", "backend.tasks.huey"],
        "web": [npm, "--prefix", "frontend", "run", "dev"],
    }
    running = {name: subprocess.Popen(cmd, cwd=ROOT) for name, cmd in commands.items()}
    # The API starts again when its code changes, so that the web page never asks it for something it lacks.
    # uvicorn's own --reload cannot be used: on Windows its signal stops the worker and the web page too.
    code, edited = code_state(), False
    try:
        while True:
            now = code_state()
            if now != code:
                code, edited = now, True
                print("The code changed, so the API is starting again.")
                stop(running["api"])
                running["api"] = subprocess.Popen(commands["api"], cwd=ROOT)
            for name, process in running.items():
                if name == "api" and edited:
                    continue  # a mistake in half-written code is put right by the next change
                if process.poll() is not None:
                    print(f"{name} stopped with code {process.returncode}, so stopping the rest.")
                    return 1
            time.sleep(1)
    except KeyboardInterrupt:
        return 0
    finally:
        for process in running.values():
            stop(process)


if __name__ == "__main__":
    sys.exit(main())
