"""Phone notifications for the owner (Web Push), used by the installable owner app.

How it works:
- Each phone that taps "Turn on notifications" in the dashboard gives the site a "subscription"
  (an address at Google/Apple/Mozilla's push service). It is stored in db.json.
- When a customer sends a request, notify_owner() sends a short message to every subscription.
  Phones show it even when the app is closed.
- The site signs its messages with a key pair (VAPID). It is created the first time it is needed and
  kept in data/.vapid_private.pem, so it survives updates and is included in the nightly backup.
  Do not delete that file: phones would have to turn notifications on again.
"""
import base64
import json
import logging
import os
import threading

from cryptography.hazmat.primitives import serialization
from py_vapid import Vapid02
from pywebpush import WebPushException, webpush

from .storage import DATA_DIR, _locked, update_db

log = logging.getLogger(__name__)
KEY_FILE = os.path.join(DATA_DIR, ".vapid_private.pem")
_vapid = None


def _key():
    """The site's signing key, created on first use."""
    global _vapid
    if _vapid is None:
        with _locked():  # two workers starting at once must not create two different keys
            if not os.path.exists(KEY_FILE):
                v = Vapid02()
                v.generate_keys()
                v.save_key(KEY_FILE)
                os.chmod(KEY_FILE, 0o600)
            _vapid = Vapid02.from_file(KEY_FILE)
    return _vapid


def public_key():
    """The key the browser needs to subscribe (base64url, uncompressed EC point)."""
    raw = _key().public_key.public_bytes(serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint)
    return base64.urlsafe_b64encode(raw).decode().rstrip("=")


def _claims():
    # Push services want a contact address for the sender.
    return {"sub": os.environ.get("VAPID_SUBJECT", "mailto:owner@urieldiamond.in")}


def send_to_all(payload):
    """Sends one message to every subscribed phone. Removes subscriptions the push service says are
    gone (phone uninstalled the app or turned notifications off). Returns (sent, removed)."""
    from .storage import read_db

    subs = read_db().get("pushSubscriptions", [])
    data = json.dumps(payload)
    sent, gone = 0, []
    for s in subs:
        try:
            webpush(subscription_info={"endpoint": s["endpoint"], "keys": s["keys"]}, data=data,
                    vapid_private_key=_key(), vapid_claims=dict(_claims()), timeout=10, ttl=86400)
            sent += 1
        except WebPushException as e:
            code = getattr(e.response, "status_code", None)
            if code in (404, 410):
                gone.append(s["endpoint"])
            else:
                log.warning("Push to %s failed: %s", s.get("label", "?"), e)
        except Exception as e:  # network problems must never break the request that triggered it
            log.warning("Push to %s failed: %s", s.get("label", "?"), e)
    if gone:
        update_db(lambda db: db.__setitem__("pushSubscriptions", [x for x in db.get("pushSubscriptions", []) if x["endpoint"] not in gone]))
    return sent, len(gone)


def notify_owner(payload):
    """Sends in the background, so the customer's form is answered straight away."""
    threading.Thread(target=send_to_all, args=(payload,), daemon=True).start()


def request_payload(req):
    idea = " ".join(str(req.get("details", "")).split())
    return {
        "title": f"New {req.get('type', 'design').lower()} request from {req.get('name', 'a customer')}",
        "body": (idea[:140] + "…") if len(idea) > 140 else idea,
        "url": "/admin#requests",
        "tag": f"request-{req.get('id', '')}",
    }
