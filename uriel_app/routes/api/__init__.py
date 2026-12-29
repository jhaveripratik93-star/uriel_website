"""JSON endpoints (/api/...) used by the website forms and the owner dashboard.

One file per feature:
  customer_requests.py     Customer design requests: the "Request a design" form, and the owner's Requests tab
  updates_signup.py        "Get updates" sign-ups: the small card on the website, and the dashboard's Updates list tab
  owner_login.py           Owner sign-in and sign-out for the dashboard (5 wrong passwords block an IP for 15 minutes).
  pieces.py                Pieces of jewellery (dashboard → Pieces tab): add, edit, remove.
  jewellery_collections.py Collections (dashboard → Collections tab): add, edit, delete.
  transformations.py       Transformations (dashboard → New transformation / Transformations tabs): create, publish, delete, customer feedback.
  phone_notifications.py   Owner phone notifications (dashboard → Notifications on this phone): turn on, turn off, test.
  promotion.py             The promotion banner on the home page (dashboard → Promotion tab).
  home_and_about.py        Home page text, the About section and the shop details (dashboard → Home & About tab).
  helpers.py               Small shared helpers (JSON answers, form fields, mobile numbers).
"""
from flask import Blueprint

bp = Blueprint("api", __name__, url_prefix="/api")

# Importing the feature files registers their endpoints on bp.
from . import (  # noqa: E402,F401
    customer_requests,
    home_and_about,
    jewellery_collections,
    owner_login,
    phone_notifications,
    pieces,
    promotion,
    transformations,
    updates_signup,
)
