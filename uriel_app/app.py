"""Uriel Diamonds by Vinay Jewellers: website and owner dashboard (Flask).

Run locally:   python run_dev.py            (http://127.0.0.1:5000)
Production:    gunicorn -c gunicorn.conf.py app:app
"""
import os
import re
from datetime import datetime, timedelta
from urllib.parse import quote

from dotenv import load_dotenv
from flask import Flask, jsonify, render_template, request
from flask_wtf.csrf import CSRFError, CSRFProtect
from werkzeug.exceptions import HTTPException, RequestEntityTooLarge
from werkzeug.middleware.proxy_fix import ProxyFix

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(BASE_DIR, ".env"))

from routes import api, files, owner_pages, pages, seo  # noqa: E402  (needs the environment loaded first)
from utils import campaigns, photo_sizes  # noqa: E402
from utils import seo as seo_helpers  # noqa: E402
from utils.defaults import INTERESTS, TYPE_BY_SLUG  # noqa: E402
from utils.assets import BEFORE_PAINT_SCRIPT, OWNER_SCRIPTS, SITE_SCRIPTS, asset_version  # noqa: E402
from utils.feedback_clips import media_type  # noqa: E402
from utils.storage import read_db  # noqa: E402

csrf = CSRFProtect()

MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

# Only our own files: no inline scripts, no third-party content. Inline style attributes are
# allowed because the photo viewer and sliders move elements with style="transform: ...".
CSP = "; ".join(
    [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob:",
        "media-src 'self' blob:",
        "font-src 'self'",
        "connect-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'none'",
    ]
)


def create_app():
    app = Flask(__name__, static_folder="static", static_url_path="/static")

    secret = os.environ.get("SECRET_KEY") or os.environ.get("SESSION_SECRET")
    if not secret:
        raise RuntimeError("SECRET_KEY is not set. Add it to .env (see .env.example).")
    production = os.environ.get("FLASK_ENV", "production") == "production"

    app.config.update(
        SECRET_KEY=secret,
        SESSION_COOKIE_NAME="uriel_session",
        SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SAMESITE="Lax",
        SESSION_COOKIE_SECURE=production,  # owner login needs HTTPS in production
        PERMANENT_SESSION_LIFETIME=timedelta(hours=12),
        # Up to 8 photos of 8 MB in one form, plus room for the rest of the form.
        MAX_CONTENT_LENGTH=100 * 1024 * 1024,
        WTF_CSRF_TIME_LIMIT=None,  # the token lives as long as the session
        WTF_CSRF_SSL_STRICT=production,
        TEMPLATES_AUTO_RELOAD=not production,
        SEND_FILE_MAX_AGE_DEFAULT=timedelta(days=30),
    )

    # The ?v= tag on CSS/JS links: a short fingerprint of the files, so browsers fetch fresh copies
    # after every update instead of reusing an old (or broken) saved copy.
    app.config["ASSET_VERSION"] = asset_version(app.static_folder)

    # Behind nginx: trust one proxy for the client IP and http/https.
    app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1)
    csrf.init_app(app)

    app.register_blueprint(pages.bp)
    app.register_blueprint(files.bp)
    app.register_blueprint(api.bp)
    app.register_blueprint(owner_pages.bp)
    app.register_blueprint(seo.bp)

    register_template_helpers(app)
    register_errors(app)

    @app.after_request
    def security_headers(resp):
        resp.headers.setdefault("Content-Security-Policy", CSP)
        resp.headers.setdefault("X-Content-Type-Options", "nosniff")
        resp.headers.setdefault("X-Frame-Options", "DENY")
        resp.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        resp.headers.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
        if production and request.is_secure:
            resp.headers.setdefault("Strict-Transport-Security", "max-age=31536000")
        return resp

    return app


def register_template_helpers(app):
    @app.template_filter("date_in")
    def date_in(iso):
        """'2026-11-26T...' -> '26 Nov 2026'."""
        try:
            d = datetime.fromisoformat(str(iso).replace("Z", "+00:00"))
            return f"{d.day} {MONTHS[d.month - 1]} {d.year}"
        except ValueError:
            return ""

    @app.template_filter("digits")
    def digits(value, keep_plus=False):
        return re.sub(r"[^\d+]" if keep_plus else r"\D", "", str(value or ""))

    @app.template_filter("paragraphs")
    def paragraphs(text):
        return [p for p in re.split(r"\n{2,}", str(text or "")) if p.strip()]

    @app.template_filter("pad2")
    def pad2(n):
        return f"{int(n):02d}"

    @app.template_global()
    def split_headline(headline):
        """'Your imagination, set in diamonds.' -> ('Your imagination', 'set in diamonds.')"""
        first, *rest = re.split(r",\s*", headline or "")
        return first, ", ".join(rest)

    @app.template_global()
    def enquire_url(item):
        t = TYPE_BY_SLUG.get(item.get("category"), "Other")
        return f"/request?type={quote(t)}&item={quote(item.get('title', ''))}"

    @app.template_global()
    def whatsapp_url(phone, text=""):
        """wa.me link for a customer's number. Indian numbers without a country code get +91:
        '98765 43210' and '098765 43210' -> 919876543210. Returns '' if the number is too short."""
        d = re.sub(r"\D", "", str(phone or ""))
        if len(d) == 11 and d.startswith("0"):
            d = d[1:]
        if len(d) == 10:
            d = "91" + d
        if len(d) < 11:
            return ""
        return f"https://wa.me/{d}" + (f"?text={quote(text)}" if text else "")

    app.add_template_global(media_type)

    # Smaller photo copies (utils/photo_sizes.py), page addresses and Google data (utils/seo.py),
    # promotion end dates (utils/campaigns.py).
    app.add_template_global(photo_sizes.srcset, "srcset")
    app.add_template_global(photo_sizes.small, "small_photo")
    app.add_template_global(seo_helpers.piece_url, "piece_url")
    app.add_template_global(seo_helpers.absolute_url, "absolute_url")
    app.add_template_global(seo_helpers.share_image_url, "share_image_url")
    app.add_template_global(seo_helpers.store_data, "store_data")
    app.add_template_global(campaigns.promo_has_ended, "promo_has_ended")
    app.add_template_global(campaigns.end_label, "promo_end_label")
    app.add_template_global(campaigns.end_iso, "promo_end_iso")
    app.add_template_global(INTERESTS, "interest_options")

    # CSS/JS links with the ?v= version tag (utils/assets.py lists the script files).
    @app.template_global()
    def asset(path):
        return f"/static/{path}?v={app.config.get('ASSET_VERSION', '1')}"

    app.add_template_global(SITE_SCRIPTS, "site_scripts")
    app.add_template_global(OWNER_SCRIPTS, "owner_scripts")
    app.add_template_global(BEFORE_PAINT_SCRIPT, "before_paint_script")

    @app.template_global()
    def plural(n, word):
        return f"{n} {word}" + ("" if n == 1 else "s")

    @app.context_processor
    def globals_for_templates():
        return {"year": datetime.now().year, "request_path": request.path}


def register_errors(app):
    def wants_json():
        return request.path.startswith("/api/")

    @app.errorhandler(CSRFError)
    def csrf_error(e):
        msg = "This page has expired. Please reload it and try again."
        if wants_json():
            return jsonify(error=msg), 400
        return render_template("pages/error.html", db=read_db(), code=400, message=msg), 400

    @app.errorhandler(RequestEntityTooLarge)
    def too_large(e):
        msg = "The upload is too large. Please send fewer or smaller photos (8 MB each)."
        if wants_json():
            return jsonify(error=msg), 413
        return render_template("pages/error.html", db=read_db(), code=413, message=msg), 413

    @app.errorhandler(HTTPException)
    def http_error(e):
        if wants_json():
            return jsonify(error=e.description or e.name), e.code
        message = "This page could not be found." if e.code == 404 else e.description
        db = read_db()
        cards = pages.category_cards(db) if e.code == 404 else []  # "Popular collections" on the 404 page
        return render_template("pages/error.html", db=db, code=e.code, message=message, cards=cards), e.code

    @app.errorhandler(Exception)
    def server_error(e):
        app.logger.exception("Unhandled error")
        if wants_json():
            return jsonify(error="Something went wrong. Please try again."), 500
        return render_template("pages/error.html", db=read_db(), code=500, message="Something went wrong. Please try again."), 500


app = create_app()
