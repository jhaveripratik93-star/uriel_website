"""Public pages of the website: one function per page, each showing a template from templates/pages/.

The words and layout of each page are in its template (see templates/README.md). This file only
collects the data a page shows, for example which pieces are "new".
"""
from flask import Blueprint, abort, redirect, render_template, request

from utils.campaigns import promo_is_live
from utils.defaults import BUDGETS, REQUEST_TYPES
from utils.seo import find_piece, piece_slug, piece_url
from utils.storage import read_db

bp = Blueprint("pages", __name__)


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
    published = [j for j in db["journeys"] if j.get("published")]
    # Customer quotes (step 04 of the transformations) for the "What our customers say" band.
    quotes = [j for j in published if (j.get("feedbackText") or "").strip()][:3]
    return render_template(
        "pages/home/index.html",
        db=db,
        showcase=items,
        transformations=published[:6],
        quotes=quotes,
        show_promo=promo_is_live(db.get("promo")),
        cards=category_cards(db),
    )


@bp.route("/pieces/<slug>")
def piece(slug):
    """One piece: large photos, its story, WhatsApp enquiry, and similar pieces."""
    db = read_db()
    item = find_piece(db, slug)
    if not item:
        abort(404)
    if slug != piece_slug(item):  # renamed piece, or a shortened link: go to its current address
        return redirect(piece_url(item), code=301)
    cat = next((c for c in db["categories"] if c["slug"] == item.get("category")), None)
    same = [i for i in db["items"] if i.get("category") == item.get("category") and i["id"] != item["id"]]
    others = [i for i in db["items"] if i.get("category") != item.get("category")]
    similar = (same + others)[:4]  # fill up with other collections when this one is small
    cat_name = cat["name"] if cat else "Jewellery"
    return render_template("pages/piece_detail.html", db=db, item=item, category=cat, cat_name=cat_name, similar=similar)


@bp.route("/collections")
def collections():
    db = read_db()
    return render_template("pages/collections.html", db=db, cards=category_cards(db))


@bp.route("/collections/<slug>")
def category(slug):
    db = read_db()
    cat = next((c for c in db["categories"] if c["slug"] == slug), None)
    if not cat:
        abort(404)
    items = [i for i in db["items"] if i.get("category") == slug]
    hero_image = cat.get("image") or (items[0]["images"][0] if items and items[0].get("images") else "")
    return render_template("pages/collection_detail.html", db=db, category=cat, items=items, hero_image=hero_image)


@bp.route("/arrivals")
def arrivals():
    db = read_db()
    return render_template(
        "pages/new_and_festive.html",
        db=db,
        new_items=[i for i in db["items"] if i.get("isNew")],
        festive_items=[i for i in db["items"] if i.get("festive")],
    )


@bp.route("/transformations")
def transformations():
    db = read_db()
    return render_template("pages/transformations.html", db=db, journeys=[j for j in db["journeys"] if j.get("published")])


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
    return render_template("pages/request_design.html", db=db, defaults=defaults, types=REQUEST_TYPES, budgets=BUDGETS)
