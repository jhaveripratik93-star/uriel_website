"""Home page text, "Meet the designer", the Google rating, the About section and the shop details
(dashboard → Home & About tab)."""
import re

from flask import request
from utils.auth import admin_required_json
from utils.photos import ImageError, delete_uploads, save_images
from utils.storage import update_db
from utils.validate import clip_lines, safe_https, safe_link
from .helpers import checked, fail, form, ok

from . import bp


def _facts(raw):
    """'25+ | years of craft' lines -> [{"value": "25+", "label": "years of craft"}] (at most 3)."""
    facts = []
    for line in clip_lines(raw, 80, 10):
        value, _, label = line.partition("|")
        if value.strip():
            facts.append({"value": value.strip()[:12], "label": label.strip()[:40]})
    return facts[:3]


def _rating(raw):
    """'4.9' or '4,9' -> '4.9'; '' if empty; None if it is not between 1 and 5."""
    raw = (raw or "").strip().replace(",", ".")
    if not raw:
        return ""
    try:
        value = float(raw)
    except ValueError:
        return None
    return f"{value:.1f}" if 1 <= value <= 5 else None


@bp.post("/admin/site")
@admin_required_json
def save_site():
    cta_link = form("home_ctaLink", 300)
    if cta_link and not safe_link(cta_link):
        return fail("Button link must start with / or https://")
    map_url = form("shop_mapUrl", 500)
    if map_url and not safe_https(map_url):
        return fail("Map link must start with https://")
    google_url = form("reviews_googleUrl", 500)
    if google_url and not safe_https(google_url):
        return fail("Google reviews link must start with https://")
    rating = _rating(form("reviews_googleRating", 5))
    if rating is None:
        return fail("Google rating must be a number from 1 to 5, e.g. 4.8")
    count = re.sub(r"\D", "", form("reviews_googleCount", 8))
    headline = form("home_headline", 120)
    if not headline:
        return fail("Home headline is required.")
    added = []
    try:
        added = save_images([request.files.get("about_image")], 1)
        story_added = save_images([request.files.get("story_image")], 1)
    except ImageError as e:
        delete_uploads(added)  # the About photo, if only the second photo failed
        return fail(str(e))
    removing = checked("about_removeImage")
    story_removing = checked("story_removeImage")

    instagram = form("shop_instagram", 60)
    instagram = re.sub(r"^.*instagram\.com/", "", instagram, flags=re.I).lstrip("@")
    instagram = re.sub(r"[^A-Za-z0-9._]", "", instagram)

    def mutate(db):
        prev = db["site"]["about"].get("image", "")
        story_prev = db["site"]["story"].get("image", "")
        db["site"] = {
            "home": {
                "eyebrow": form("home_eyebrow", 60),
                "headline": headline,
                "text": form("home_text", 400),
                "updates": clip_lines(request.form.get("home_updates"), 200, 12),
                "ctaLabel": form("home_ctaLabel", 30),
                "ctaLink": cta_link,
            },
            "story": {
                "eyebrow": form("story_eyebrow", 60),
                "title": form("story_title", 120),
                "text": form("story_text", 1200),
                "facts": _facts(request.form.get("story_facts")),
                "signature": form("story_signature", 60),
                "image": story_added[0] if story_added else ("" if story_removing else story_prev),
            },
            "reviews": {"googleRating": rating, "googleCount": count, "googleUrl": google_url},
            "about": {
                "title": form("about_title", 120),
                "text": form("about_text", 3000),
                "image": added[0] if added else ("" if removing else prev),
            },
            "shop": {
                "name": form("shop_name", 100),
                "address": form("shop_address", 300),
                "phone": form("shop_phone", 30),
                "whatsapp": re.sub(r"[^\d+]", "", form("shop_whatsapp", 20)),
                "email": form("shop_email", 120),
                "instagram": instagram,
                "hours": form("shop_hours", 300),
                "mapUrl": map_url,
            },
        }
        old = [prev] if (added or removing) else []
        return old + ([story_prev] if (story_added or story_removing) else [])

    try:
        old = update_db(mutate)
    except Exception:
        delete_uploads(added + story_added)
        raise
    # Sample photos (/demo/...) are never deleted: delete_uploads only removes /api/uploads/ files.
    delete_uploads(old)
    return ok()
