"""Owner phone notifications (dashboard → Notifications on this phone): turn on, turn off, test."""
from flask import jsonify, request
from utils.auth import admin_required_json
from utils.phone_notifications import public_key, send_to_all
from utils.storage import now_iso, update_db
from utils.validate import clip
from .helpers import fail, ok

from . import bp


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
