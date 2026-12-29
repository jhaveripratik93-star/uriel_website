"""Content storage: one JSON file (data/db.json) plus uploaded photos in data/uploads.

The file format is the same one the Next.js version used, so existing data works unchanged.

Safety:
- Writes go to a temporary file that then replaces db.json in one step, so a crash or power cut
  can never leave a half-written file.
- update_db() holds an exclusive lock (a lock file shared by all Gunicorn workers and threads)
  from reading to writing, so two saves at the same moment cannot overwrite each other.
"""
import copy
import json
import os
import threading
import uuid
from contextlib import contextmanager
from datetime import datetime, timezone

from .defaults import DEFAULT_CATEGORIES, DEFAULT_SITE, LEGACY_CATEGORY

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.abspath(os.environ.get("URIEL_DATA_DIR") or os.path.join(BASE_DIR, "data"))
DB_FILE = os.path.join(DATA_DIR, "db.json")
UPLOAD_DIR = os.path.join(DATA_DIR, "uploads")
LOCK_FILE = os.path.join(DATA_DIR, ".db.lock")

# pushSubscriptions: the owner's phones that receive a notification for each new request (utils/phone_notifications.py).
# subscribers: visitors who left their name and mobile in the "Get updates" card, to hear about new designs.
EMPTY = {"requests": [], "journeys": [], "promo": None, "categories": [], "items": [], "site": None, "pushSubscriptions": [], "subscribers": []}

_thread_lock = threading.Lock()


def _ensure():
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    if not os.path.exists(DB_FILE):
        _write(copy.deepcopy(EMPTY))


@contextmanager
def _locked():
    """Exclusive lock across threads (threading.Lock) and processes (OS file lock)."""
    with _thread_lock:
        os.makedirs(DATA_DIR, exist_ok=True)
        with open(LOCK_FILE, "a+b") as fh:
            if os.name == "nt":
                import msvcrt

                fh.seek(0)
                msvcrt.locking(fh.fileno(), msvcrt.LK_LOCK, 1)
                try:
                    yield
                finally:
                    fh.seek(0)
                    msvcrt.locking(fh.fileno(), msvcrt.LK_UNLCK, 1)
            else:
                import fcntl

                fcntl.flock(fh, fcntl.LOCK_EX)
                try:
                    yield
                finally:
                    fcntl.flock(fh, fcntl.LOCK_UN)


def _write(db):
    tmp = f"{DB_FILE}.{os.getpid()}.{threading.get_ident()}.tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        json.dump(db, fh, ensure_ascii=False, indent=2)
        fh.flush()
        os.fsync(fh.fileno())
    os.replace(tmp, DB_FILE)


def _normalise(parsed):
    db = {**copy.deepcopy(EMPTY), **parsed}
    if not db.get("categories"):
        db["categories"] = copy.deepcopy(DEFAULT_CATEGORIES)
    if not isinstance(db.get("items"), list):
        db["items"] = []
    for key in ("requests", "journeys", "pushSubscriptions", "subscribers"):
        if not isinstance(db.get(key), list):
            db[key] = []

    # Upgrade data saved by the very first version, which had a flat list of "designs".
    if parsed.get("designs") and not db["items"]:
        db["items"] = [
            {
                "id": d.get("id") or new_id(),
                "createdAt": d.get("createdAt") or now_iso(),
                "title": d.get("title", ""),
                "category": LEGACY_CATEGORY.get(d.get("category"), "rings"),
                "description": d.get("description", ""),
                "images": [d["image"]] if d.get("image") else [],
                "isNew": True,
                "festive": False,
                "spin": False,
            }
            for d in parsed["designs"]
        ]
    db.pop("designs", None)

    s = parsed.get("site") or {}
    db["site"] = {
        part: {**copy.deepcopy(DEFAULT_SITE[part]), **(s.get(part) or {})} for part in DEFAULT_SITE
    }
    return db


def read_db():
    _ensure()
    with open(DB_FILE, encoding="utf-8") as fh:
        return _normalise(json.load(fh))


def update_db(mutator):
    """Runs mutator(db) under the lock, saves the result, and returns what mutator returned."""
    with _locked():
        db = read_db()
        result = mutator(db)
        _write(db)
        return result


def new_id():
    return str(uuid.uuid4())


def now_iso():
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")
