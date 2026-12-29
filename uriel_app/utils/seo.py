"""Search engines and link previews: full page addresses, piece page addresses, and the shop
details in the form Google reads (schema.org).

SITE_URL in .env (e.g. https://urieldiamond.in) fixes the address used in link previews, the
sitemap and Google data. Without it the address the visitor used is taken.
"""
import os
import re

from flask import request

from .photo_sizes import share_image
from .validate import slugify

# The shop is in Mumbai. Used in the Google data together with the address typed in the dashboard.
SHOP_LOCALITY = "Mumbai"
SHOP_REGION = "Maharashtra"
SHOP_COUNTRY = "IN"
DEFAULT_SHARE_IMAGE = "/static/img/share-default.jpg"


def site_url():
    return (os.environ.get("SITE_URL") or request.url_root).rstrip("/")


def absolute_url(path):
    """'/collections' -> 'https://urieldiamond.in/collections'. Full addresses are kept."""
    path = path or "/"
    if re.match(r"^https?://", path):
        return path
    return site_url() + ("" if path.startswith("/") else "/") + path


def piece_slug(item):
    """'Halo Ring' with id 3fc2c9c6-... -> 'halo-ring-3fc2c9c6'. The id part keeps it unique."""
    return f"{slugify(item.get('title', '')) or 'piece'}-{str(item.get('id', ''))[:8]}"


def piece_url(item):
    return f"/pieces/{piece_slug(item)}"


def find_piece(db, slug):
    """The piece for an address like 'halo-ring-3fc2c9c6' (only the last 8 characters count,
    so the address keeps working after the piece is renamed)."""
    key = (slug or "").rsplit("-", 1)[-1]
    if not re.match(r"^[a-f0-9]{8}$", key):
        return None
    return next((i for i in db["items"] if str(i.get("id", "")).startswith(key)), None)


def share_image_url(url):
    """Full address of a small JPEG for link previews."""
    return absolute_url(share_image(url) if url else DEFAULT_SHARE_IMAGE)


def store_data(db):
    """schema.org JewelryStore: name, address, phone, opening hours text, Instagram."""
    shop = db["site"]["shop"]
    data = {
        "@context": "https://schema.org",
        "@type": "JewelryStore",
        "name": shop.get("name") or "Uriel Diamonds by Vinay Jewellers",
        "url": site_url() + "/",
        "logo": absolute_url("/static/img/logo.png"),
        "image": absolute_url(DEFAULT_SHARE_IMAGE),
        "description": "Bespoke diamond rings, earrings, chains and bracelets designed for you by Vinay Jewellers.",
        "address": {
            "@type": "PostalAddress",
            "streetAddress": ", ".join(line.strip() for line in (shop.get("address") or "").splitlines() if line.strip()),
            "addressLocality": SHOP_LOCALITY,
            "addressRegion": SHOP_REGION,
            "addressCountry": SHOP_COUNTRY,
        },
    }
    if shop.get("phone"):
        data["telephone"] = shop["phone"]
    if shop.get("email"):
        data["email"] = shop["email"]
    if shop.get("mapUrl"):
        data["hasMap"] = shop["mapUrl"]
    if shop.get("instagram"):
        data["sameAs"] = [f"https://www.instagram.com/{shop['instagram']}"]
    return data
