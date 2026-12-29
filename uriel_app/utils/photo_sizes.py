"""Smaller copies of photos, so phones download a photo the size they show it.

Every owner photo is saved once at full size (1600 x 1200 JPEG, utils/photos.py). Next to it the site
serves smaller copies with the same address plus a width:

    /api/uploads/<id>.jpg       full size (also opened by the full-screen viewer)
    /api/uploads/<id>-480.webp  480 px wide WebP: cards on phones, small thumbnails
    /api/uploads/<id>-960.webp  960 px wide WebP: cards on desktop
    /api/uploads/<id>-960.jpg   960 px wide JPEG: link previews (WhatsApp, Facebook)

The same works for the sample photos in /demo/. Copies are made the first time they are asked for
(or straight after an upload) and kept in data/variants/. They can always be deleted: they are
made again when needed. Templates use srcset() below; static/js/site/core.js has the same rule.
"""
import functools
import logging
import os
import re
import tempfile

from PIL import Image

from .storage import DATA_DIR, UPLOAD_DIR

WIDTHS = (480, 960)
VARIANT_DIR = os.path.join(DATA_DIR, "variants")
DEMO_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "static", "demo")

UPLOAD_URL = re.compile(r"^/api/uploads/([a-f0-9-]{36})\.jpg$")
DEMO_URL = re.compile(r"^/demo/([a-z0-9-]+)\.jpg$")
UPLOAD_VARIANT = re.compile(r"^([a-f0-9-]{36})-(480|960)\.(webp|jpg)$")
DEMO_VARIANT = re.compile(r"^([a-z0-9-]+)-(480|960)\.(webp|jpg)$")

log = logging.getLogger(__name__)


def _source_path(url):
    m = UPLOAD_URL.match(url or "")
    if m:
        return os.path.join(UPLOAD_DIR, m.group(1) + ".jpg")
    m = DEMO_URL.match(url or "")
    if m:
        return os.path.join(DEMO_DIR, m.group(1) + ".jpg")
    return ""


@functools.lru_cache(maxsize=2048)
def _width(path, mtime):
    with Image.open(path) as im:
        return im.size[0]


def photo_width(url):
    """Width in pixels of a stored photo, or 0 if it is not one of ours."""
    path = _source_path(url)
    try:
        return _width(path, os.path.getmtime(path)) if path else 0
    except OSError:
        return 0


def variant_url(url, width, ext="webp"):
    """Address of a smaller copy, or the photo itself if it has no smaller copies."""
    if not _source_path(url) or width not in WIDTHS:
        return url or ""
    return f"{url[:-4]}-{width}.{ext}"


def srcset(url):
    """srcset for an <img>: the smaller WebP copies plus the original. '' for other images."""
    full = photo_width(url)
    if not full:
        return ""
    parts = [f"{variant_url(url, w)} {w}w" for w in WIDTHS if w < full]
    return ", ".join(parts + [f"{url} {full}w"]) if parts else ""


def small(url):
    """Smallest copy, for thumbnails."""
    return variant_url(url, WIDTHS[0]) if photo_width(url) > WIDTHS[0] else (url or "")


def share_image(url):
    """960 px JPEG copy for link previews (WhatsApp shows previews under about 300 KB)."""
    return variant_url(url, 960, "jpg") if photo_width(url) > 960 else (url or "")


def variant_file(kind, name):
    """Path of a smaller copy (made now if needed), or '' if the name or the original is not valid.
    kind: "upload" or "demo"."""
    m = (UPLOAD_VARIANT if kind == "upload" else DEMO_VARIANT).match(name)
    if not m:
        return ""
    base, width, ext = m.group(1), int(m.group(2)), m.group(3)
    src = os.path.join(UPLOAD_DIR if kind == "upload" else DEMO_DIR, base + ".jpg")
    if not os.path.isfile(src):
        return ""
    out = os.path.join(VARIANT_DIR, f"{kind}-{base}-{width}.{ext}")
    if not os.path.isfile(out) or os.path.getmtime(out) < os.path.getmtime(src):
        _make(src, out, width, ext)
    return out


def _make(src, out, width, ext):
    os.makedirs(VARIANT_DIR, exist_ok=True)
    with Image.open(src) as im:
        im = im.convert("RGB")
        if im.width > width:
            im = im.resize((width, round(im.height * width / im.width)), Image.Resampling.LANCZOS)
        # Write to a temporary file first, so a visitor never receives a half-written copy.
        fd, tmp = tempfile.mkstemp(dir=VARIANT_DIR, suffix=".tmp")
        os.close(fd)
        try:
            if ext == "webp":
                im.save(tmp, "WEBP", quality=80, method=4)
            else:
                im.save(tmp, "JPEG", quality=80, optimize=True, progressive=True)
            os.replace(tmp, out)
        finally:
            if os.path.exists(tmp):
                os.remove(tmp)


def make_all(url):
    """Makes the smaller copies of a new upload straight away, so the first visitor gets them fast."""
    m = UPLOAD_URL.match(url or "")
    if not m:
        return
    for w in WIDTHS:
        for ext in ("webp", "jpg") if w == 960 else ("webp",):
            try:
                variant_file("upload", f"{m.group(1)}-{w}.{ext}")
            except Exception as e:  # a missing copy is made again on first view
                log.warning("Could not make %s-%s.%s: %s", m.group(1), w, ext, e)


def delete_for(name):
    """Removes the smaller copies of an upload (called when the photo is deleted)."""
    base = name.rsplit(".", 1)[0]
    for w in WIDTHS:
        for ext in ("webp", "jpg"):
            try:
                os.remove(os.path.join(VARIANT_DIR, f"upload-{base}-{w}.{ext}"))
            except FileNotFoundError:
                pass
            except OSError as e:
                log.warning("Could not delete copy of %s: %s", name, e)
