"""Public pages."""
import os

from flask import Blueprint, abort, redirect, render_template, request, send_from_directory

from utils.defaults import REQUEST_TYPES
from utils.images import UPLOAD_NAME
from utils.media import media_type
from utils.storage import UPLOAD_DIR, read_db

bp = Blueprint("public", __name__)
STATIC_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "static")

# Short reasons to trust the shop (engagengrow's "trust strip")
TRUST = [
    ("Designed by Vinay", "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"),
    ("Made to order", "M6 3h12l3 6-9 12L3 9Z M3 9h18"),
    ("Hand-crafted", "M20 6 9 17l-5-5"),
    ("Free consultation", "M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 21l2.1-5.6A8.4 8.4 0 1 1 21 11.5Z"),
]

# How a bespoke piece is made (engagengrow's dark "loop" section)
PROCESS_STEPS = [
    ("Share your idea", "A photo, a sketch or a few words"),
    ("Vinay designs", "Customised options made for you"),
    ("You choose", "Refine it together until it is right"),
    ("Hand-crafted", "Made in gold with chosen diamonds"),
    ("Yours forever", "Delivered, ready to be treasured"),
]

REQUEST_STEPS = [
    ("Share your idea", "Describe the piece and add any reference photos."),
    ("Vinay customises it", "You receive tailored design options to choose from."),
    ("Crafted for you", "The approved design is made by hand and delivered."),
]


def category_cards(db):
    """Each category with its piece count and a cover photo (its own, else its first piece's)."""
    cards = []
    for c in db["categories"]:
        in_cat = [i for i in db["items"] if i.get("category") == c["slug"]]
        first = in_cat[0]["images"][0] if in_cat and in_cat[0].get("images") else ""
        cards.append({**c, "count": len(in_cat), "cover": c.get("image") or first})
    return cards


@bp.route("/")
def home():
    db = read_db()
    newest = [i for i in db["items"] if i.get("isNew")]
    # If nothing is marked "new" yet, show the most recently added pieces instead.
    items = (newest or db["items"])[:10]
    transformations = [j for j in db["journeys"] if j.get("published")][:6]
    return render_template(
        "home.html",
        db=db,
        showcase=items,
        transformations=transformations,
        cards=category_cards(db),
        trust=TRUST,
        process_steps=PROCESS_STEPS,
    )


@bp.route("/collections")
def collections():
    db = read_db()
    return render_template("collections.html", db=db, cards=category_cards(db))


@bp.route("/collections/<slug>")
def category(slug):
    db = read_db()
    cat = next((c for c in db["categories"] if c["slug"] == slug), None)
    if not cat:
        abort(404)
    items = [i for i in db["items"] if i.get("category") == slug]
    hero_image = cat.get("image") or (items[0]["images"][0] if items and items[0].get("images") else "")
    return render_template("category.html", db=db, category=cat, items=items, hero_image=hero_image)


@bp.route("/arrivals")
def arrivals():
    db = read_db()
    return render_template(
        "arrivals.html",
        db=db,
        new_items=[i for i in db["items"] if i.get("isNew")],
        festive_items=[i for i in db["items"] if i.get("festive")],
    )


@bp.route("/transformations")
def transformations():
    db = read_db()
    return render_template("transformations.html", db=db, journeys=[j for j in db["journeys"] if j.get("published")])


@bp.route("/app")
def owner_app():
    # Short link to share with the owner: installs the owner app.
    return redirect("/admin/install", code=302)


@bp.route("/journeys")
def journeys_redirect():
    # The page used to be called "Custom Journeys"; keep old links working.
    return redirect("/transformations", code=302)


@bp.route("/request")
def request_page():
    # "Enquire about this piece" links pre-fill the form.
    t = request.args.get("type", "")
    item = request.args.get("item", "")[:100]
    defaults = {
        "type": t if t in REQUEST_TYPES else "",
        "details": f"I am interested in: {item}\n\n" if item else "",
    }
    db = read_db()
    return render_template("request.html", db=db, defaults=defaults, steps=REQUEST_STEPS, types=REQUEST_TYPES)


# ── Files ──────────────────────────────────────────────────────────────────────

@bp.route("/api/uploads/<name>")
def upload(name):
    """Uploaded photos and feedback clips. Names are random UUIDs, so they cannot be guessed.
    Byte ranges are supported, so videos can be skipped forward without downloading them first."""
    if not UPLOAD_NAME.match(name):
        abort(404)
    resp = send_from_directory(UPLOAD_DIR, name, max_age=31536000, mimetype=media_type(name) or None, conditional=True)
    resp.headers["Cache-Control"] = "public, max-age=31536000, immutable"
    return resp


@bp.route("/demo/<path:name>")
def demo(name):
    """Sample photos (kept at /demo/... so the URLs saved in db.json keep working)."""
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
    """Background script of the owner app (static/js/sw.js). Served from the site root so it may
    control /admin; never cached, so updates reach phones straight away."""
    resp = send_from_directory(os.path.join(STATIC_DIR, "js"), "sw.js", mimetype="text/javascript", max_age=0)
    resp.headers["Cache-Control"] = "no-cache"
    return resp


@bp.route("/health")
def health():
    read_db()  # fails loudly if the data file is unreadable
    return {"status": "ok"}
