"""Small input helpers shared by the routes."""
import re
import unicodedata


def clip(value, n):
    """Text from a form field, trimmed and cut to n characters."""
    return str(value if value is not None else "").strip()[:n]


def clip_lines(value, per_line, max_lines):
    lines = [s.strip()[:per_line] for s in re.split(r"\r?\n", str(value or ""))]
    return [s for s in lines if s][:max_lines]


def safe_link(value):
    """Site-relative path or https link only (blocks javascript:, data:, //host, etc.)."""
    return value if re.match(r"^(/(?!/)|https://)", value or "") else ""


def safe_https(value):
    return value if re.match(r"^https://", value or "") else ""


def slugify(text):
    s = unicodedata.normalize("NFKD", str(text)).lower()
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s[:40]
