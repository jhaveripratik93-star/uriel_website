"""The promotion banner on the home page (dashboard → Promotion tab), with an optional end date."""
from flask import request
from utils.auth import admin_required_json
from utils.campaigns import parse_end_date
from utils.photos import ImageError, delete_uploads, save_images
from utils.storage import update_db
from utils.validate import safe_link
from .helpers import checked, fail, form, ok

from . import bp


@bp.post("/admin/promo")
@admin_required_json
def save_promo():
    headline = form("headline", 120)
    if not headline:
        return fail("Headline is required.")
    link = form("ctaLink", 300)
    if link and not safe_link(link):
        return fail("Button link must start with / or https://")
    ends = parse_end_date(form("endsAt", 10))
    if ends is None:
        return fail("End date is not a valid date.")
    try:
        added = save_images([request.files.get("image")], 1)
    except ImageError as e:
        return fail(str(e))
    removing = checked("removeImage")

    def mutate(db):
        prev = (db.get("promo") or {}).get("image", "")
        db["promo"] = {
            "enabled": checked("enabled"),
            "eyebrow": form("eyebrow", 60),
            "headline": headline,
            "text": form("text", 500),
            "ctaLabel": form("ctaLabel", 30),
            "ctaLink": link,
            "image": added[0] if added else ("" if removing else prev),
            # Last day of the offer (India time); the banner hides itself after it. "" = no end date.
            "endsAt": ends,
        }
        return prev if (added or removing) else ""

    old = update_db(mutate)
    delete_uploads([old])
    return ok()
