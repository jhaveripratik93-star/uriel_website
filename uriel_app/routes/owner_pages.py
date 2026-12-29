"""Owner pages under /admin: login, dashboard, the app install page, the app manifest and the
transformation preview. Templates: templates/owner/."""
from flask import Blueprint, abort, jsonify, redirect, render_template

from utils.auth import is_admin
from utils.defaults import REQUEST_STATUSES
from utils.storage import read_db

bp = Blueprint("owner", __name__, url_prefix="/admin")


@bp.after_request
def no_index(resp):
    resp.headers["X-Robots-Tag"] = "noindex, nofollow"
    resp.headers["Cache-Control"] = "no-store"
    return resp


@bp.route("")
@bp.route("/")
def dashboard():
    db = read_db()
    if not is_admin():
        return render_template("owner/login.html", db=db)
    names = {c["slug"]: c["name"] for c in db["categories"]}
    counts = {c["slug"]: sum(1 for i in db["items"] if i.get("category") == c["slug"]) for c in db["categories"]}
    return render_template("owner/dashboard.html", db=db, names=names, counts=counts, statuses=REQUEST_STATUSES)


@bp.route("/install")
def install():
    """Page to share with the owner (short link: /app). It installs the owner app: one tap on
    Android/desktop Chrome or Edge, step-by-step help on iPhone. It lives inside /admin so the
    browser offers to install the app from it."""
    return render_template("owner/install_app.html", db=read_db())


@bp.route("/manifest.webmanifest")
def manifest():
    """Lets the owner install the dashboard as an app ("Add to Home screen")."""
    data = {
        "name": "Uriel Owner",
        "short_name": "Uriel Owner",
        "description": "Uriel Diamonds owner dashboard: requests, pieces and transformations.",
        "start_url": "/admin#requests",
        "scope": "/admin",
        "display": "standalone",
        "background_color": "#faf7f0",
        "theme_color": "#9bbab5",
        "icons": [
            {"src": "/static/img/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
            {"src": "/static/img/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
        ],
    }
    resp = jsonify(data)
    resp.headers["Content-Type"] = "application/manifest+json"
    return resp


@bp.route("/preview/<jid>")
def preview(jid):
    """Owner-only preview of a transformation as visitors will see it, even if it is a draft."""
    if not is_admin():
        return redirect("/admin")
    db = read_db()
    journey = next((j for j in db["journeys"] if j["id"] == jid), None)
    if not journey:
        abort(404)
    return render_template("owner/transformation_preview.html", db=db, journey=journey)
