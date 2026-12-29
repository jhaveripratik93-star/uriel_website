"""Saving uploaded photos.

Every photo the owner uploads is stored at one fixed size, 1600 x 1200 (4:3), the shape of the
photo frames used across the site. Customers' reference photos are only shrunk, never cropped,
so no detail of their idea is lost. All photos are re-saved as JPEG, which also removes hidden
data such as the GPS location.
"""
import logging
import os
import re
import uuid

from PIL import Image, ImageFilter, ImageOps

from . import photo_sizes
from .storage import UPLOAD_DIR, _ensure

IMAGE_WIDTH = 1600
IMAGE_HEIGHT = 1200
REFERENCE_MAX = 2000
MAX_BYTES = 8 * 1024 * 1024
ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}
ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}
# Photos, plus the customer-feedback audio/video clips saved by utils/feedback_clips.py.
UPLOAD_NAME = re.compile(r"^[a-f0-9-]+\.(jpg|png|webp|mp3|m4a|ogg|wav|weba|mp4|mov|webm)$")

# Refuse absurdly large pictures (decompression bombs) before decoding them.
Image.MAX_IMAGE_PIXELS = 60_000_000


class ImageError(ValueError):
    """A problem with an uploaded photo; the message is safe to show to the user."""


def _best_window(profile, size):
    """Start index of the window of `size` values with the largest total."""
    if size >= len(profile):
        return 0
    total = best = sum(profile[:size])
    start = 0
    for i in range(size, len(profile)):
        total += profile[i] - profile[i - size]
        if total > best:
            best, start = total, i - size + 1
    return start


def _smart_crop_box(img, ratio):
    """Crop box with the target ratio that keeps the most detailed part of the photo.

    The jewellery is usually the busiest part of a product photo, so the box is slid along the
    long side to where the most edges are.
    """
    w, h = img.size
    if abs(w / h - ratio) < 0.01:
        return (0, 0, w, h)
    scale = 200 / max(w, h)
    small = img.convert("L").resize((max(1, round(w * scale)), max(1, round(h * scale))))
    edges = small.filter(ImageFilter.FIND_EDGES)
    sw, sh = edges.size
    if w / h > ratio:  # too wide: choose the best horizontal position
        crop_w = round(h * ratio)
        profile = list(edges.resize((sw, 1), Image.Resampling.BOX).getdata())
        x = round(_best_window(profile, max(1, round(crop_w * scale))) / scale)
        x = min(max(0, x), w - crop_w)
        return (x, 0, x + crop_w, h)
    crop_h = round(w / ratio)  # too tall: choose the best vertical position
    profile = list(edges.resize((1, sh), Image.Resampling.BOX).getdata())
    y = round(_best_window(profile, max(1, round(crop_h * scale))) / scale)
    y = min(max(0, y), h - crop_h)
    return (0, y, w, y + crop_h)


def _process(fh, crop):
    with Image.open(fh) as src:
        if src.format not in ALLOWED_FORMATS:
            raise ImageError("Only JPG, PNG or WebP images are allowed.")
        img = ImageOps.exif_transpose(src)  # turn phone photos the right way up
        img.load()
    if img.mode in ("RGBA", "LA", "P"):
        rgba = img.convert("RGBA")
        img = Image.new("RGB", rgba.size, (255, 255, 255))  # transparent areas become white
        img.paste(rgba, mask=rgba.getchannel("A"))
    else:
        img = img.convert("RGB")

    if crop:
        img = img.crop(_smart_crop_box(img, IMAGE_WIDTH / IMAGE_HEIGHT))
        img = img.resize((IMAGE_WIDTH, IMAGE_HEIGHT), Image.Resampling.LANCZOS)
    else:
        img.thumbnail((REFERENCE_MAX, REFERENCE_MAX), Image.Resampling.LANCZOS)
    return img


def save_images(files, max_count=8, crop=True):
    """Saves uploaded files (werkzeug FileStorage) as JPEGs and returns their public URLs.

    crop=True crops and resizes to exactly IMAGE_WIDTH x IMAGE_HEIGHT.
    crop=False only shrinks large photos (customers' reference photos).
    Raises ImageError with a user-facing message. On error, nothing is left on disk.
    """
    _ensure()
    valid = [f for f in files if f and f.filename]
    if len(valid) > max_count:
        raise ImageError(f"Please upload at most {max_count} images.")
    for f in valid:
        if (f.mimetype or "").lower() not in ALLOWED_TYPES:
            raise ImageError("Only JPG, PNG or WebP images are allowed.")
        f.stream.seek(0, os.SEEK_END)
        size = f.stream.tell()
        f.stream.seek(0)
        if size > MAX_BYTES:
            raise ImageError("Each image must be under 8 MB.")

    urls = []
    for f in valid:
        try:
            img = _process(f.stream, crop)
        except ImageError:
            delete_uploads(urls)
            raise
        except Exception:
            delete_uploads(urls)
            raise ImageError(f'"{(f.filename or "image")[:60]}" could not be read as a photo.')
        name = f"{uuid.uuid4()}.jpg"
        img.save(os.path.join(UPLOAD_DIR, name), "JPEG", quality=85, optimize=True, progressive=True)
        urls.append(f"/api/uploads/{name}")
    if crop:  # owner photos are shown on the site: make the smaller copies now (utils/photo_sizes.py)
        for u in urls:
            photo_sizes.make_all(u)
    return urls


def delete_uploads(urls):
    """Removes uploaded files. A file that cannot be removed is logged, never an error for the user:
    the save has already happened, and a leftover file only costs disk space."""
    for u in urls or []:
        name = str(u).rsplit("/", 1)[-1]
        if UPLOAD_NAME.match(name):
            try:
                os.remove(os.path.join(UPLOAD_DIR, name))
            except FileNotFoundError:
                pass
            except OSError as e:
                logging.getLogger(__name__).warning("Could not delete upload %s: %s", name, e)
            photo_sizes.delete_for(name)
