""""Get updates" sign-ups: the small card on the website, and the dashboard's Updates list tab
(Excel download, remove)."""
import re

from flask import make_response, request
from utils.auth import admin_required_json
from utils.defaults import INTERESTS
from utils.phone_notifications import notify_owner
from utils.storage import new_id, now_iso, read_db, update_db
from .helpers import fail, form, indian_mobile, ok

from . import bp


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
    # Optional: what they want to hear about (Diwali, weddings, ...). Only the listed choices are kept.
    chosen = set(request.form.getlist("interests"))
    interests = [i for i in INTERESTS if i in chosen]
    entry = {"id": new_id(), "createdAt": now_iso(), "name": name, "phone": phone, "page": form("page", 120), "interests": interests}

    def mutate(db):
        subs = db["subscribers"]
        same = next((s for s in subs if s["phone"] == phone), None)
        if same:  # signing up twice updates the name and adds any new interests
            same["name"] = name
            had = set(same.get("interests") or [])
            same["interests"] = [i for i in INTERESTS if i in had or i in chosen]
            return "again"
        if len(subs) >= 20000:
            return "full"
        subs.insert(0, entry)
        return "new"

    result = update_db(mutate)
    if result == "full":
        return fail("Sign-ups are closed for now. Please contact the shop.", 503)
    if result == "new":
        about = ", ".join(interests) if interests else "new designs"
        notify_owner({"title": f"New updates sign-up: {name}", "body": f"+{phone} wants to hear about {about}.", "url": "/admin#subscribers", "tag": f"sub-{entry['id']}"})
    return ok()


@bp.get("/admin/subscribers.csv")
@admin_required_json
def subscribers_csv():
    """Download the updates list (opens in Excel / Google Sheets).
    ?interest=Weddings downloads only the people who chose that interest."""
    import csv
    import io

    wanted = request.args.get("interest", "")
    if wanted and wanted not in INTERESTS:
        return fail("Unknown interest.", 404)
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["Name", "Mobile", "Signed up", "Interested in", "Page"])
    # A leading apostrophe stops spreadsheets treating names like "=..." as formulas.
    safe = lambda v: "'" + v if str(v)[:1] in "=+-@" else v  # noqa: E731
    for s in read_db()["subscribers"]:
        interests = s.get("interests") or []
        if wanted and wanted not in interests:
            continue
        w.writerow([safe(s["name"]), "+" + s["phone"], s["createdAt"][:10], ", ".join(interests), safe(s.get("page", ""))])
    resp = make_response("\ufeff" + buf.getvalue())  # BOM so Excel reads names in any language
    resp.headers["Content-Type"] = "text/csv; charset=utf-8"
    suffix = "-" + re.sub(r"[^a-z0-9]+", "-", wanted.lower()).strip("-") if wanted else ""
    resp.headers["Content-Disposition"] = f"attachment; filename=uriel-updates-list{suffix}.csv"
    return resp


@bp.delete("/admin/subscribers/<sid>")
@admin_required_json
def delete_subscriber(sid):
    def mutate(db):
        before = len(db["subscribers"])
        db["subscribers"] = [s for s in db["subscribers"] if s["id"] != sid]
        return len(db["subscribers"]) < before

    return ok() if update_db(mutate) else fail("Not found", 404)
