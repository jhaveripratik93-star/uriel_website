"""Owner sign-in and sign-out for the dashboard (5 wrong passwords block an IP for 15 minutes)."""
from flask import request
from utils.auth import check_password, clear_failures, is_blocked, log_in, log_out, record_failure
from .helpers import client_ip, fail, ok

from . import bp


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
