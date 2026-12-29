"""CSS and JavaScript files the pages load, and the ?v= version tag added to their links.

To add a script: save it in static/js/site/ (public pages) or static/js/owner/ (owner pages) and add
it to the right list below. Keep core.js first: the other files use its helpers.
"""
import hashlib
import os

# Runs before the page is drawn (marks that JavaScript is on, keeps the "Install app" offer).
BEFORE_PAINT_SCRIPT = "js/site/before-paint.js"

# Public pages (also loaded on owner pages). One file per feature.
SITE_SCRIPTS = [
    "js/site/core.js",              # small helpers shared by the files below
    "js/site/photo-viewer.js",      # full-screen photo viewer: zoom, rotate, tilt, 360°
    "js/site/photo-thumbnails.js",  # small photos under a photo that switch it
    "js/site/home-showcase.js",     # home page "Newly designed" card and photo strip
    "js/site/carousel.js",          # sliders with arrows and dots (transformations, arrivals)
    "js/site/auto-scroll.js",       # home page "Latest from the atelier" box
    "js/site/scroll-reveal.js",     # sections fading in while scrolling
    "js/site/request-form.js",      # "Request a design" form: photo previews, WhatsApp option
    "js/site/updates-signup.js",    # "Get updates" card and its menu item
    "js/site/image-loading.js",     # gold shimmer behind photos until they load
    "js/site/share.js",             # "Share this piece" button on piece pages
    "js/site/countdown.js",         # "Ends in 3 days" on the promotion banner
]

# Owner pages (/admin): login, dashboard, app install page.
OWNER_SCRIPTS = [
    "js/owner/core.js",             # talking to the server, busy buttons, background script
    "js/owner/install-app.js",      # /app install page
    "js/owner/login.js",            # owner login form
    "js/owner/dashboard.js",        # tabs, messages, saving forms, delete/publish/edit buttons
    "js/owner/notifications.js",    # "Notifications on this phone" panel
    "js/owner/live-previews.js",    # previews of a new piece and of the promotion banner
    "js/owner/updates-list.js",     # Updates list tab: show one interest group (Weddings, ...)
]


def asset_version(static_folder):
    """Short fingerprint of every CSS and JS file: it changes whenever any of them changes, so
    browsers fetch fresh copies after an update instead of using an old saved copy."""
    digest = hashlib.sha256()
    for sub in ("css", "js"):
        root = os.path.join(static_folder, sub)
        for folder, _, names in sorted(os.walk(root)):
            for name in sorted(names):
                with open(os.path.join(folder, name), "rb") as fh:
                    digest.update(name.encode() + fh.read())
    return digest.hexdigest()[:10]
