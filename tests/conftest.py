import os
import tempfile

# Set before backend.config is imported, so tests never touch real songs.
os.environ["UKESYNC_DATA_DIR"] = tempfile.mkdtemp(prefix="ukesync-test-")
os.environ["UKESYNC_JOBS_IMMEDIATE"] = "1"
