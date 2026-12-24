"""Owner login: one shared password (ADMIN_PASSWORD) and a signed Flask session cookie.

Failed logins are limited to 5 per 15 minutes per IP address. The count is kept in a small file
next to db.json so all Gunicorn workers share it.
"""
import hashlib
import hmac
import json
import os
import time
from functools import wraps

from flask import jsonify, session

from .storage import DATA_DIR, _locked

SESSION_HOURS = 12
MAX_FAILS = 5
WINDOW_SECONDS = 15 * 60
ATTEMPTS_FILE = os.path.join(DATA_DIR, ".login_attempts.json")


def _digest(s):
    return hashlib.sha256(str(s).encode("utf-8")).digest()


def check_password(given):
    real = os.environ.get("ADMIN_PASSWORD", "")
    if not real or not isinstance(given, str):
        return False
    return hmac.compare_digest(_digest(given), _digest(real))


def log_in():
    session.clear()
    session.permanent = True
    session["admin_until"] = int(time.time()) + SESSION_HOURS * 3600


def log_out():
    session.clear()


def is_admin():
    until = session.get("admin_until")
    return isinstance(until, int) and until > time.time()


def admin_required_json(view):
    @wraps(view)
    def wrapper(*args, **kwargs):
        if not is_admin():
            return jsonify(error="Unauthorized"), 401
        return view(*args, **kwargs)

    return wrapper


# ── Failed-login limit ─────────────────────────────────────────────────────────

def _load_attempts():
    try:
        with open(ATTEMPTS_FILE, encoding="utf-8") as fh:
            data = json.load(fh)
        return data if isinstance(data, dict) else {}
    except (FileNotFoundError, ValueError):
        return {}


def _save_attempts(data):
    tmp = ATTEMPTS_FILE + ".tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        json.dump(data, fh)
    os.replace(tmp, ATTEMPTS_FILE)


def _fresh(data):
    now = time.time()
    return {ip: rec for ip, rec in data.items() if now - rec.get("t", 0) <= WINDOW_SECONDS}


def is_blocked(ip):
    with _locked():
        rec = _fresh(_load_attempts()).get(ip)
    return bool(rec and rec.get("n", 0) >= MAX_FAILS)


def record_failure(ip):
    with _locked():
        data = _fresh(_load_attempts())
        rec = data.get(ip) or {"n": 0, "t": time.time()}
        rec["n"] += 1
        data[ip] = rec
        _save_attempts(data)


def clear_failures(ip):
    with _locked():
        data = _fresh(_load_attempts())
        if data.pop(ip, None) is not None:
            _save_attempts(data)
