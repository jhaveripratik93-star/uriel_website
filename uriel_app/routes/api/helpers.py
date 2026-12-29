"""Small helpers shared by the API endpoints: JSON answers, reading form fields, mobile numbers."""
import re

from flask import jsonify, request
from utils.validate import clip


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


def indian_mobile(raw):
    """'98765 43210', '+91 98765-43210', '098765 43210' -> '919876543210'. '' if it is not a valid number."""
    d = re.sub(r"\D", "", str(raw or ""))
    if len(d) == 11 and d.startswith("0"):
        d = d[1:]
    if len(d) == 10:
        d = "91" + d
    return d if 11 <= len(d) <= 15 else ""
