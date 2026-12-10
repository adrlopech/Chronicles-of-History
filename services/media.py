"""ffmpeg helpers shared by the upload checks."""
import re
import shutil
import subprocess
from typing import Optional


def get_ffmpeg_bin() -> str:
    return shutil.which("ffmpeg") or "ffmpeg"


def ffmpeg_duration(path) -> Optional[float]:
    """Length in seconds of an audio or video file, read from ffmpeg's header; None if it cannot be read."""
    try:
        log = subprocess.run([get_ffmpeg_bin(), "-hide_banner", "-i", str(path)], capture_output=True, text=True).stderr
    except OSError:
        return None
    m = re.search(r"Duration: (\d+):(\d+):([\d.]+)", log)
    return int(m[1]) * 3600 + int(m[2]) * 60 + float(m[3]) if m else None
