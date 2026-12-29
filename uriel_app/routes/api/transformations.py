"""Transformations (dashboard → New transformation / Transformations tabs): create, publish, delete,
and step 04 customer feedback (text, voice note, video)."""
from flask import request
from utils.auth import admin_required_json
from utils.photos import ImageError, delete_uploads, save_images
from utils.feedback_clips import save_media
from utils.storage import new_id, now_iso, update_db
from .helpers import checked, fail, files, form, ok

from . import bp


@bp.post("/admin/journeys")
@admin_required_json
def create_journey():
    title = form("title", 120)
    category = form("category", 20) or "Ring"
    if not title:
        return fail("Title is required.")
    request_id = form("requestId", 60)
    saved = []
    try:
        custom = save_images(files("customImages"), 8)
        saved += custom
        final = save_images(files("finalImages"), 8)
        saved += final
        extra = save_images(files("requestImages"), 5)
        saved += extra
    except ImageError as e:
        delete_uploads(saved)
        return fail(str(e))

    def mutate(db):
        src = next((r for r in db["requests"] if r["id"] == request_id), None) if request_id else None
        j = {
            "id": new_id(),
            "createdAt": now_iso(),
            "title": title,
            "category": category,
            "requestId": src["id"] if src else "",
            "requestText": form("requestText", 2000) or (src.get("details", "") if src else ""),
            "requestImages": (list(src.get("images", [])) if src else []) + extra,
            "customNote": form("customNote", 2000),
            "customImages": custom,
            "finalNote": form("finalNote", 2000),
            "finalImages": final,
            "published": checked("published"),
        }
        db["journeys"].insert(0, j)
        if src and src.get("status") == "new":
            src["status"] = "in-progress"
        return j["id"]

    try:
        jid = update_db(mutate)
    except Exception:
        delete_uploads(saved)
        raise
    return ok(id=jid)


@bp.patch("/admin/journeys/<jid>")
@admin_required_json
def publish_journey(jid):
    published = (request.get_json(silent=True) or {}).get("published")
    if not isinstance(published, bool):
        return fail("Bad request")

    def mutate(db):
        j = next((x for x in db["journeys"] if x["id"] == jid), None)
        if j:
            j["published"] = published
        return bool(j)

    return ok() if update_db(mutate) else fail("Not found", 404)


@bp.delete("/admin/journeys/<jid>")
@admin_required_json
def delete_journey(jid):
    def mutate(db):
        i = next((n for n, x in enumerate(db["journeys"]) if x["id"] == jid), -1)
        if i < 0:
            return None
        j = db["journeys"].pop(i)
        # Don't delete request images still owned by the original request.
        owned = {u for r in db["requests"] for u in r.get("images", [])}
        clips = [j.get("feedbackAudio", ""), j.get("feedbackVideo", "")]
        return [u for u in j.get("requestImages", []) if u not in owned] + j.get("customImages", []) + j.get("finalImages", []) + clips

    images = update_db(mutate)
    if images is None:
        return fail("Not found", 404)
    delete_uploads(images)
    return ok()


@bp.post("/admin/journeys/<jid>/feedback")
@admin_required_json
def save_feedback(jid):
    """Step 04 of a transformation: the customer's own words, as text, a voice clip and/or a video."""
    text = form("feedbackText", 1500)
    author = form("feedbackAuthor", 80)
    added = []
    try:
        audio = save_media(request.files.get("feedbackAudio"), "audio")
        if audio:
            added.append(audio)
        video = save_media(request.files.get("feedbackVideo"), "video")
        if video:
            added.append(video)
    except ImageError as e:
        delete_uploads(added)
        return fail(str(e))
    old = []

    def mutate(db):
        j = next((x for x in db["journeys"] if x["id"] == jid), None)
        if not j:
            return "Transformation not found."
        for key, new, remove in (("feedbackAudio", audio, checked("removeAudio")), ("feedbackVideo", video, checked("removeVideo"))):
            if (new or remove) and j.get(key):
                old.append(j[key])
            j[key] = new or ("" if remove else j.get(key, ""))
        j["feedbackText"] = text
        j["feedbackAuthor"] = author
        return ""

    error = update_db(mutate)
    if error:
        delete_uploads(added)
        return fail(error, 404)
    delete_uploads(old)
    return ok()
