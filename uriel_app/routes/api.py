"""JSON endpoints used by the request form and the owner dashboard.

The URLs and methods are the same as in the Next.js version.
"""
import re

from flask import Blueprint, jsonify, make_response, request

from utils.auth import (
    admin_required_json,
    check_password,
    clear_failures,
    is_blocked,
    log_in,
    log_out,
    record_failure,
)
from utils.defaults import REQUEST_STATUSES, REQUEST_TYPES
from utils.images import ImageError, delete_uploads, save_images
from utils.media import save_media
from utils.push import notify_owner, public_key, request_payload, send_to_all
from utils.storage import new_id, now_iso, read_db, update_db
from utils.validate import clip, clip_lines, safe_https, safe_link, slugify

bp = Blueprint("api", __name__, url_prefix="/api")


def fail(error, status=400):
    return jsonify(error=error), status


def ok(**extra):
    return jsonify(ok=True, **extra)


def form(key, n):
    return clip(request.form.get(key), n)


def checked(key):
    return request.form.get(key) == "on"


def files(key):
    return request.files.getlist(key)


def client_ip():
    # nginx sets X-Real-IP to the visitor's address; ProxyFix (app.py) handles X-Forwarded-For.
    return request.remote_addr or "local"


# ── Public ─────────────────────────────────────────────────────────────────────

def indian_mobile(raw):
    """'98765 43210', '+91 98765-43210', '098765 43210' -> '919876543210'. '' if it is not a valid number."""
    d = re.sub(r"\D", "", str(raw or ""))
    if len(d) == 11 and d.startswith("0"):
        d = d[1:]
    if len(d) == 10:
        d = "91" + d
    return d if 11 <= len(d) <= 15 else ""


@bp.post("/subscribe")
def subscribe():
    """The "Get updates" card: a visitor leaves their name and mobile to hear about new designs."""
    if form("website", 10):  # honeypot field: only bots fill it in
        return ok()
    name = form("name", 80)
    phone = indian_mobile(form("phone", 30))
    if not name:
        return fail("Please enter your name.")
    if not phone:
        return fail("Please enter a valid mobile number.")
    entry = {"id": new_id(), "createdAt": now_iso(), "name": name, "phone": phone, "page": form("page", 120)}

    def mutate(db):
        subs = db["subscribers"]
        same = next((s for s in subs if s["phone"] == phone), None)
        if same:  # signing up twice only updates the name
            same["name"] = name
            return "again"
        if len(subs) >= 20000:
            return "full"
        subs.insert(0, entry)
        return "new"

    result = update_db(mutate)
    if result == "full":
        return fail("Sign-ups are closed for now. Please contact the shop.", 503)
    if result == "new":
        notify_owner({"title": f"New updates sign-up: {name}", "body": f"+{phone} wants to hear about new designs.", "url": "/admin#subscribers", "tag": f"sub-{entry['id']}"})
    return ok()


@bp.get("/admin/subscribers.csv")
@admin_required_json
def subscribers_csv():
    """Download the updates list (opens in Excel / Google Sheets)."""
    import csv
    import io

    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["Name", "Mobile", "Signed up", "Page"])
    for s in read_db()["subscribers"]:
        # A leading apostrophe stops spreadsheets treating names like "=..." as formulas.
        safe = lambda v: "'" + v if str(v)[:1] in "=+-@" else v
        w.writerow([safe(s["name"]), "+" + s["phone"], s["createdAt"][:10], safe(s.get("page", ""))])
    resp = make_response("\ufeff" + buf.getvalue())  # BOM so Excel reads names in any language
    resp.headers["Content-Type"] = "text/csv; charset=utf-8"
    resp.headers["Content-Disposition"] = "attachment; filename=uriel-updates-list.csv"
    return resp


@bp.delete("/admin/subscribers/<sid>")
@admin_required_json
def delete_subscriber(sid):
    def mutate(db):
        before = len(db["subscribers"])
        db["subscribers"] = [s for s in db["subscribers"] if s["id"] != sid]
        return len(db["subscribers"]) < before

    return ok() if update_db(mutate) else fail("Not found", 404)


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


# ── Login ──────────────────────────────────────────────────────────────────────

@bp.post("/admin/login")
def login():
    ip = client_ip()
    if is_blocked(ip):
        return fail("Too many attempts. Try again later.", 429)
    data = request.get_json(silent=True) or {}
    if not check_password(data.get("password")):
        record_failure(ip)
        return fail("Incorrect password.", 401)
    clear_failures(ip)
    log_in()
    return ok()


@bp.post("/admin/logout")
def logout():
    log_out()
    return ok()


# ── Pieces ─────────────────────────────────────────────────────────────────────

@bp.post("/admin/items")
@admin_required_json
def create_item():
    title, category = form("title", 100), form("category", 60)
    if not title:
        return fail("Title is required.")
    if not any(c["slug"] == category for c in read_db()["categories"]):
        return fail("Please choose a category.")
    try:
        images = save_images(files("images"), 8)
    except ImageError as e:
        return fail(str(e))
    if not images:
        return fail("Please add at least one photo.")
    item = {
        "id": new_id(),
        "createdAt": now_iso(),
        "title": title,
        "category": category,
        "description": form("description", 800),
        "images": images,
        "isNew": checked("isNew"),
        "festive": checked("festive"),
        "spin": checked("spin"),
    }
    try:
        update_db(lambda db: db["items"].insert(0, item))
    except Exception:
        delete_uploads(images)
        raise
    return ok()


@bp.put("/admin/items/<item_id>")
@admin_required_json
def update_item(item_id):
    title, category = form("title", 100), form("category", 60)
    if not title:
        return fail("Title is required.")
    remove = set(request.form.getlist("removeImages"))
    try:
        added = save_images(files("images"), 8)
    except ImageError as e:
        return fail(str(e))

    removed = []

    def mutate(db):
        item = next((x for x in db["items"] if x["id"] == item_id), None)
        if not item:
            return "Item not found."
        if not any(c["slug"] == category for c in db["categories"]):
            return "Please choose a category."
        kept = [u for u in item["images"] if u not in remove]
        nxt = kept + added
        if not nxt:
            return "An item needs at least one photo."
        if len(nxt) > 12:
            return "An item can have at most 12 photos."
        removed.extend(u for u in item["images"] if u in remove)
        item.update(
            title=title,
            category=category,
            description=form("description", 800),
            isNew=checked("isNew"),
            festive=checked("festive"),
            spin=checked("spin"),
            images=nxt,
        )
        return ""

    try:
        error = update_db(mutate)
    except Exception:
        delete_uploads(added)
        raise
    if error:
        delete_uploads(added)
        return fail(error)
    delete_uploads(removed)
    return ok()


@bp.delete("/admin/items/<item_id>")
@admin_required_json
def delete_item(item_id):
    def mutate(db):
        for i, x in enumerate(db["items"]):
            if x["id"] == item_id:
                return db["items"].pop(i)["images"]
        return None

    images = update_db(mutate)
    if images is None:
        return fail("Not found", 404)
    delete_uploads(images)
    return ok()


# ── Collections ────────────────────────────────────────────────────────────────

@bp.post("/admin/categories")
@admin_required_json
def create_category():
    name = form("name", 40)
    base = slugify(name)
    if not name or not base:
        return fail("Please enter a category name.")
    try:
        images = save_images([request.files.get("image")], 1)
    except ImageError as e:
        return fail(str(e))

    def mutate(db):
        if len(db["categories"]) >= 12:
            return "You can have at most 12 categories."
        slug, n = base, 2
        while any(c["slug"] == slug for c in db["categories"]):
            slug, n = f"{base}-{n}", n + 1
        db["categories"].append(
            {"slug": slug, "name": name, "description": form("description", 600), "image": images[0] if images else ""}
        )
        return ""

    error = update_db(mutate)
    if error:
        delete_uploads(images)
        return fail(error)
    return ok()


@bp.put("/admin/categories/<slug>")
@admin_required_json
def update_category(slug):
    name = form("name", 40)
    if not name:
        return fail("Please enter a category name.")
    try:
        added = save_images([request.files.get("image")], 1)
    except ImageError as e:
        return fail(str(e))
    removing = checked("removeImage")
    old = []

    def mutate(db):
        c = next((x for x in db["categories"] if x["slug"] == slug), None)
        if not c:
            return "Category not found."
        if (added or removing) and c.get("image"):
            old.append(c["image"])
        c["name"] = name
        c["description"] = form("description", 600)
        c["image"] = added[0] if added else ("" if removing else c.get("image", ""))
        return ""

    error = update_db(mutate)
    if error:
        delete_uploads(added)
        return fail(error)
    delete_uploads(old)
    return ok()


@bp.delete("/admin/categories/<slug>")
@admin_required_json
def delete_category(slug):
    def mutate(db):
        i = next((n for n, x in enumerate(db["categories"]) if x["slug"] == slug), -1)
        if i < 0:
            return {"error": "Category not found.", "status": 404}
        if any(it.get("category") == slug for it in db["items"]):
            return {"error": "Move or delete this category's items first.", "status": 400}
        if len(db["categories"]) <= 1:
            return {"error": "Keep at least one category.", "status": 400}
        return {"image": db["categories"].pop(i).get("image", "")}

    result = update_db(mutate)
    if result.get("error"):
        return fail(result["error"], result["status"])
    delete_uploads([result["image"]])
    return ok()


# ── Transformations ────────────────────────────────────────────────────────────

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


# ── Phone notifications for the owner ──────────────────────────────────────────

@bp.get("/admin/push/key")
@admin_required_json
def push_key():
    return jsonify(publicKey=public_key())


@bp.post("/admin/push/subscribe")
@admin_required_json
def push_subscribe():
    data = request.get_json(silent=True) or {}
    sub = data.get("subscription") or {}
    endpoint = str(sub.get("endpoint", ""))
    keys = sub.get("keys") or {}
    if not endpoint.startswith("https://") or len(endpoint) > 1000 or not keys.get("p256dh") or not keys.get("auth"):
        return fail("This browser did not give a valid notification address.")
    entry = {
        "endpoint": endpoint,
        "keys": {"p256dh": clip(keys["p256dh"], 200), "auth": clip(keys["auth"], 100)},
        "label": clip(data.get("label"), 80) or "Phone",
        "createdAt": now_iso(),
    }

    def mutate(db):
        subs = [s for s in db["pushSubscriptions"] if s["endpoint"] != endpoint]
        if len(subs) >= 10:
            return "At most 10 devices can receive notifications. Turn one off first."
        db["pushSubscriptions"] = subs + [entry]
        return ""

    error = update_db(mutate)
    return fail(error) if error else ok()


@bp.post("/admin/push/unsubscribe")
@admin_required_json
def push_unsubscribe():
    endpoint = str((request.get_json(silent=True) or {}).get("endpoint", ""))
    update_db(lambda db: db.__setitem__("pushSubscriptions", [s for s in db["pushSubscriptions"] if s["endpoint"] != endpoint]))
    return ok()


@bp.post("/admin/push/test")
@admin_required_json
def push_test():
    sent, removed = send_to_all({"title": "Uriel notifications are on", "body": "You will get a message like this for every new design request.", "url": "/admin#requests", "tag": "test"})
    if not sent:
        return fail("No device received it. Turn notifications on again on this phone.")
    return ok(sent=sent)


# ── Requests ───────────────────────────────────────────────────────────────────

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


# ── Promotion and site text ────────────────────────────────────────────────────

@bp.post("/admin/promo")
@admin_required_json
def save_promo():
    headline = form("headline", 120)
    if not headline:
        return fail("Headline is required.")
    link = form("ctaLink", 300)
    if link and not safe_link(link):
        return fail("Button link must start with / or https://")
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
        }
        return prev if (added or removing) else ""

    old = update_db(mutate)
    delete_uploads([old])
    return ok()


@bp.post("/admin/site")
@admin_required_json
def save_site():
    cta_link = form("home_ctaLink", 300)
    if cta_link and not safe_link(cta_link):
        return fail("Button link must start with / or https://")
    map_url = form("shop_mapUrl", 500)
    if map_url and not safe_https(map_url):
        return fail("Map link must start with https://")
    headline = form("home_headline", 120)
    if not headline:
        return fail("Home headline is required.")
    try:
        added = save_images([request.files.get("about_image")], 1)
    except ImageError as e:
        return fail(str(e))
    removing = checked("about_removeImage")

    instagram = form("shop_instagram", 60)
    instagram = re.sub(r"^.*instagram\.com/", "", instagram, flags=re.I).lstrip("@")
    instagram = re.sub(r"[^A-Za-z0-9._]", "", instagram)

    def mutate(db):
        prev = db["site"]["about"].get("image", "")
        db["site"] = {
            "home": {
                "eyebrow": form("home_eyebrow", 60),
                "headline": headline,
                "text": form("home_text", 400),
                "updates": clip_lines(request.form.get("home_updates"), 200, 12),
                "ctaLabel": form("home_ctaLabel", 30),
                "ctaLink": cta_link,
            },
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
        return prev if (added or removing) else ""

    try:
        old = update_db(mutate)
    except Exception:
        delete_uploads(added)
        raise
    delete_uploads([old])
    return ok()
