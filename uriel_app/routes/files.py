"""Files served by the app: uploaded photos and clips, sample photos, the tab icon, the owner app's
background script, and the /health check used by deploy/redeploy.sh."""
import os

from flask import Blueprint, abort, redirect, send_file, send_from_directory

from utils import photo_sizes
from utils.feedback_clips import media_type
from utils.photos import UPLOAD_NAME
from utils.storage import UPLOAD_DIR, read_db

bp = Blueprint("files", __name__)
STATIC_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "static")


def _variant(kind, name, max_age):
    """A smaller copy of a photo (utils/photo_sizes.py), or None if `name` is not one."""
    path = photo_sizes.variant_file(kind, name)
    if not path:
        return None
    mimetype = "image/webp" if name.endswith(".webp") else "image/jpeg"
    resp = send_file(path, mimetype=mimetype, max_age=max_age, conditional=True)
    if max_age > 86400:
        resp.headers["Cache-Control"] = f"public, max-age={max_age}, immutable"
    return resp


@bp.route("/api/uploads/<name>")
def upload(name):
    """Uploaded photos and feedback clips. Names are random UUIDs, so they cannot be guessed.
    Byte ranges are supported, so videos can be skipped forward without downloading them first.
    <id>-480.webp etc. are smaller copies of a photo."""
    if photo_sizes.UPLOAD_VARIANT.match(name):
        return _variant("upload", name, 31536000) or abort(404)
    if not UPLOAD_NAME.match(name):
        abort(404)
    resp = send_from_directory(UPLOAD_DIR, name, max_age=31536000, mimetype=media_type(name) or None, conditional=True)
    resp.headers["Cache-Control"] = "public, max-age=31536000, immutable"
    return resp


@bp.route("/demo/<path:name>")
def demo(name):
    """Sample photos (kept at /demo/... so the URLs saved in db.json keep working)."""
    if photo_sizes.DEMO_VARIANT.match(name):
        return _variant("demo", name, 86400) or abort(404)
    return send_from_directory(os.path.join(STATIC_DIR, "demo"), name, max_age=86400)


@bp.route("/favicon.ico")
def favicon():
    """Browser-tab icon: the client's U mark on its sage background."""
    return send_from_directory(STATIC_DIR, "favicon.ico", mimetype="image/x-icon", max_age=86400)


@bp.route("/icon.svg")
def icon():
    # Old address of the tab icon; now points to the logo icon.
    return redirect("/static/img/icon-512.png", code=301)


@bp.route("/sw.js")
def service_worker():
    """Background script of the owner app (static/js/owner/service-worker.js). Served from the site root so it may
    control /admin; never cached, so updates reach phones straight away."""
    resp = send_from_directory(os.path.join(STATIC_DIR, "js", "owner"), "service-worker.js", mimetype="text/javascript", max_age=0)
    resp.headers["Cache-Control"] = "no-cache"
    return resp


@bp.route("/health")
def health():
    read_db()  # fails loudly if the data file is unreadable
    return {"status": "ok"}
