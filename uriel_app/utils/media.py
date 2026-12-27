"""Saving customer-feedback audio and video clips.

The file's first bytes decide what it really is (a renamed .exe is refused), and the clip is stored
under a random name with the right extension, next to the photos in data/uploads.
Clips are stored as uploaded (no re-encoding), so phones' MP4/M4A files play everywhere.
"""
import os
import uuid

from .images import ImageError
from .storage import UPLOAD_DIR, _ensure

AUDIO_MAX = 15 * 1024 * 1024   # about 15 minutes of phone voice note
VIDEO_MAX = 60 * 1024 * 1024   # about 1-2 minutes of phone video

# extension -> content type, used when the file is served
MEDIA_TYPES = {
    "mp3": "audio/mpeg", "m4a": "audio/mp4", "ogg": "audio/ogg", "wav": "audio/wav", "weba": "audio/webm",
    "mp4": "video/mp4", "mov": "video/quicktime", "webm": "video/webm",
}


def _sniff(head, kind):
    """Extension for the file's real format, or None if it is not an allowed audio/video file."""
    if head[4:8] == b"ftyp":  # MP4 family (phones record this for both audio and video)
        brand = head[8:12]
        if kind == "audio":
            return "m4a"
        return "mov" if brand == b"qt  " else "mp4"
    if head[:4] == b"\x1a\x45\xdf\xa3":  # WebM / Matroska
        return "weba" if kind == "audio" else "webm"
    if kind == "audio":
        if head[:3] == b"ID3" or (head[0] == 0xFF and head[1] & 0xE0 == 0xE0):
            return "mp3"
        if head[:4] == b"OggS":
            return "ogg"
        if head[:4] == b"RIFF" and head[8:12] == b"WAVE":
            return "wav"
    return None


def save_media(file, kind):
    """Saves one uploaded audio or video clip and returns its URL, or '' if no file was chosen.
    kind: "audio" or "video". Raises ImageError (a user-facing message) when the file is refused."""
    if not file or not file.filename:
        return ""
    _ensure()
    file.stream.seek(0, os.SEEK_END)
    size = file.stream.tell()
    file.stream.seek(0)
    limit = AUDIO_MAX if kind == "audio" else VIDEO_MAX
    if size > limit:
        raise ImageError(f"The {kind} clip must be under {limit // (1024 * 1024)} MB.")
    if size < 64:
        raise ImageError(f"The {kind} file is empty.")
    ext = _sniff(file.stream.read(16), kind)
    file.stream.seek(0)
    if not ext:
        allowed = "MP3, M4A, OGG, WAV or WebM" if kind == "audio" else "MP4, MOV or WebM"
        raise ImageError(f'"{file.filename[:60]}" is not a supported {kind} file ({allowed}).')
    name = f"{uuid.uuid4()}.{ext}"
    file.save(os.path.join(UPLOAD_DIR, name))
    return f"/api/uploads/{name}"


def media_type(url):
    return MEDIA_TYPES.get(str(url).rsplit(".", 1)[-1].lower(), "")
