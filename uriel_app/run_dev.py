"""Run the site on this PC for development: python run_dev.py  ->  http://127.0.0.1:5000

Uses .env if present, otherwise a throwaway secret and the password "dev-password".
Cookies work over plain http here because FLASK_ENV is set to development.
"""
import os
import secrets

os.environ.setdefault("FLASK_ENV", "development")
os.environ.setdefault("SECRET_KEY", secrets.token_hex(32))
os.environ.setdefault("ADMIN_PASSWORD", "dev-password")

from app import app  # noqa: E402

if __name__ == "__main__":
    port = int(os.environ.get("DEV_PORT", 5000))
    app.run(host="127.0.0.1", port=port, debug=os.environ.get("FLASK_DEBUG") == "1", threaded=True)
