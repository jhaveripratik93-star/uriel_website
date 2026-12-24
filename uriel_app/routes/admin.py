"""Owner pages: login / dashboard and the transformation preview."""
from flask import Blueprint, abort, redirect, render_template

from utils.auth import is_admin
from utils.defaults import REQUEST_STATUSES
from utils.storage import read_db

bp = Blueprint("admin", __name__, url_prefix="/admin")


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
        return render_template("admin/login.html", db=db)
    names = {c["slug"]: c["name"] for c in db["categories"]}
    counts = {c["slug"]: sum(1 for i in db["items"] if i.get("category") == c["slug"]) for c in db["categories"]}
    return render_template("admin/dashboard.html", db=db, names=names, counts=counts, statuses=REQUEST_STATUSES)


@bp.route("/preview/<jid>")
def preview(jid):
    """Owner-only preview of a transformation as visitors will see it, even if it is a draft."""
    if not is_admin():
        return redirect("/admin")
    db = read_db()
    journey = next((j for j in db["journeys"] if j["id"] == jid), None)
    if not journey:
        abort(404)
    return render_template("admin/preview.html", db=db, journey=journey)
