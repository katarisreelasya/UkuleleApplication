"""Everything that touches FFmpeg."""

import json
import subprocess
from pathlib import Path

from .config import FFMPEG, FFPROBE, MAX_SECONDS

# Only these demuxers may open an upload, and only from local files. Without this,
# a playlist renamed to .mp3 could make FFmpeg read other files or fetch URLs.
_SAFE_INPUT = ["-protocol_whitelist", "file", "-format_whitelist", "mp3,wav,flac,mov"]

MEDIA_TYPES = {
    ".mp3": "audio/mpeg",
    ".wav": "audio/wav",
    ".flac": "audio/flac",
    ".m4a": "audio/mp4",
}


class MediaError(Exception):
    """A problem with the file, worded for the person who uploaded it."""


def _run(command: list[str], timeout: int) -> subprocess.CompletedProcess:
    try:
        return subprocess.run(
            command, capture_output=True, text=True, encoding="utf-8", errors="replace",
            timeout=timeout, stdin=subprocess.DEVNULL,
        )
    except subprocess.TimeoutExpired as error:
        raise MediaError("This file took too long to read.") from error
    except FileNotFoundError as error:
        raise RuntimeError("FFmpeg was not found. Install it, then restart UkeSync.") from error


def check_audio(path: Path) -> None:
    """Look inside the file: the extension proves nothing."""
    result = _run(
        [FFPROBE, "-v", "error", *_SAFE_INPUT, "-select_streams", "a:0",
         "-show_entries", "stream=codec_name:format=duration", "-of", "json", str(path)],
        timeout=30,
    )
    info = json.loads(result.stdout or "{}") if result.returncode == 0 else {}
    if not info.get("streams"):
        raise MediaError("This file has no audio we can read. It may be damaged or mislabelled.")
    try:
        seconds = float(info["format"]["duration"])
    except (KeyError, ValueError):
        return  # some files do not state a length; convert_to_wav still caps it
    if seconds > MAX_SECONDS:
        raise MediaError(f"This song is longer than the {MAX_SECONDS // 60}-minute limit.")


def convert_to_wav(source: Path, target: Path, full: bool = False) -> None:
    """Mono at 22050 Hz, or `full` quality for taking the recording apart."""
    result = _run(
        [FFMPEG, "-v", "error", "-y", *_SAFE_INPUT, "-i", str(source), "-map", "0:a:0",
         "-ac", "2" if full else "1", "-ar", "44100" if full else "22050", "-t", str(MAX_SECONDS), str(target)],
        timeout=180,
    )
    if result.returncode != 0 or not target.exists() or target.stat().st_size < 1000:
        raise MediaError("This file could not be decoded. It may be damaged.")
