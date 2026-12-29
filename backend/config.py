import os
from pathlib import Path

DATA_DIR = Path(os.environ.get("UKESYNC_DATA_DIR", Path(__file__).parent.parent / "data"))
AUDIO_DIR = DATA_DIR / "audio"
AUDIO_DIR.mkdir(parents=True, exist_ok=True)

FFMPEG = os.environ.get("UKESYNC_FFMPEG", "ffmpeg")
FFPROBE = os.environ.get("UKESYNC_FFPROBE", "ffprobe")

MAX_UPLOAD_BYTES = 60 * 1024 * 1024
MAX_SECONDS = 10 * 60
FREE_UPLOADS = 10  # songs that can be kept without Premium

# Tests set this to run jobs inside the request, without a worker
JOBS_IMMEDIATE = os.environ.get("UKESYNC_JOBS_IMMEDIATE") == "1"


def google_client_id() -> str | None:
    """From Google Cloud, to show the Google button. It is not a secret. Kept in data/google-client-id.txt."""
    file = DATA_DIR / "google-client-id.txt"
    return os.environ.get("UKESYNC_GOOGLE_CLIENT_ID") or (file.read_text(encoding="utf-8-sig").strip() if file.exists() else "") or None
