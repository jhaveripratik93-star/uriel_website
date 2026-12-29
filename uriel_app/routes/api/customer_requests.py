"""Customer design requests: the "Request a design" form, and the owner's Requests tab
(change status, delete)."""
from flask import request
from utils.auth import admin_required_json
from utils.defaults import REQUEST_STATUSES, REQUEST_TYPES
from utils.photos import ImageError, delete_uploads, save_images
from utils.phone_notifications import notify_owner, request_payload
from utils.storage import new_id, now_iso, update_db
from .helpers import fail, files, form, ok

from . import bp


@bp.post("/requests")
def create_request():
    if form("website", 10):  # honeypot field: only bots fill it in
        return ok()
    name, phone, email = form("name", 100), form("phone", 30), form("email", 120)
    rtype, details = form("type", 20), form("details", 3000)
    if not name or not phone or not details:
        return fail("Name, phone and your idea are required.")
    if rtype not in REQUEST_TYPES:
        return fail("Please choose a type of ornament.")
    try:
        images = save_images(files("images"), 5, crop=False)
    except ImageError as e:
        return fail(str(e))
    entry = {
        "id": new_id(),
        "createdAt": now_iso(),
        "status": "new",
        "name": name,
        "phone": phone,
        "email": email,
        "type": rtype,
        "budget": form("budget", 60),
        "metal": form("metal", 60),
        "details": details,
        "images": images,
    }
    update_db(lambda db: db["requests"].insert(0, entry))
    notify_owner(request_payload(entry))  # phone notification to the owner, sent in the background
    return ok()


@bp.patch("/admin/requests/<rid>")
@admin_required_json
def set_request_status(rid):
    status = (request.get_json(silent=True) or {}).get("status")
    if status not in REQUEST_STATUSES:
        return fail("Bad status")

    def mutate(db):
        r = next((x for x in db["requests"] if x["id"] == rid), None)
        if r:
            r["status"] = status
        return bool(r)

    return ok() if update_db(mutate) else fail("Not found", 404)


@bp.delete("/admin/requests/<rid>")
@admin_required_json
def delete_request(rid):
    def mutate(db):
        i = next((n for n, x in enumerate(db["requests"]) if x["id"] == rid), -1)
        if i < 0:
            return None
        r = db["requests"].pop(i)
        # Keep images that a transformation still uses.
        used = {u for j in db["journeys"] for u in j.get("requestImages", [])}
        return [u for u in r.get("images", []) if u not in used]

    images = update_db(mutate)
    if images is None:
        return fail("Not found", 404)
    delete_uploads(images)
    return ok()
