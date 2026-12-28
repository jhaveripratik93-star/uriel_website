"""Adds example content to the site: customer feedback (step 04) on the sample transformations,
and a "Year-End Sale is live" announcement. Safe to run more than once.

    Local:   .venv\\Scripts\\python tools\\add_examples.py
    Server:  cd /opt/uriel_app && sudo -u uriel .venv/bin/python tools/add_examples.py

What it changes (and what it never touches):
- Feedback is added only to the three sample transformations, and only if they have no feedback yet.
  Transformations the owner created are left alone.
- The promotion banner becomes the Year-End Sale. The previous promotion is printed first, so it can
  be typed back in the dashboard (Promotion tab) if needed.
- "Year-End Sale is live" is added at the top of "Latest from the atelier" (once).
- A copy of db.json is saved next to it first (db.json.before-examples).

The feedback quotes are EXAMPLES. Replace them with real customers' words (with their permission)
before launch: Dashboard → Transformations → Edit feedback.
"""
import json
import os
import shutil
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from utils.storage import DB_FILE, read_db, update_db  # noqa: E402

FEEDBACK = {
    "The Heirloom Halo Ring": (
        "It is even more beautiful than I imagined. Vinay kept the feel of my grandmother's band and "
        "the halo makes the diamond sparkle from across the room. I could not stop looking at it.",
        "Priya, Mumbai (example)",
    ),
    "Leaf Drop Earrings": (
        "I wore them at my sister's wedding and everyone asked where they were from. Light enough to "
        "wear all evening, and the leaf shape catches the light every time I turn my head.",
        "Ananya, Pune (example)",
    ),
    "Anniversary Pendant Set": (
        "My wife cried when she opened the box. Vinay sent us three designs on WhatsApp, helped us "
        "choose, and delivered two days before our anniversary. Thank you, Uriel.",
        "Rahul & Sneha, Thane (example)",
    ),
}

SALE = {
    "enabled": True,
    "eyebrow": "Year-End Sale is live",
    "headline": "Up to 20% off making charges",
    "text": "Our year-end celebration: on every ring, pair of earrings, chain and bracelet ordered before "
            "31 December, including fully custom designs by Vinay. Visit the shop or send your idea today.",
    "ctaLabel": "Request a design",
    "ctaLink": "/request",
    "image": "/demo/rings-gold-bands.jpg",
}
UPDATE_LINE = "Year-End Sale is live: up to 20% off making charges on orders placed before 31 December."


def main():
    db = read_db()
    print("Current promotion (to restore it, type these back in Dashboard -> Promotion):")
    print(json.dumps(db.get("promo"), ensure_ascii=False, indent=2))
    if not os.path.exists(DB_FILE + ".before-examples"):  # keep the copy from the first run only
        shutil.copy2(DB_FILE, DB_FILE + ".before-examples")

    def mutate(d):
        added = []
        for j in d["journeys"]:
            if j.get("title") in FEEDBACK and not (j.get("feedbackText") or j.get("feedbackAudio") or j.get("feedbackVideo")):
                j["feedbackText"], j["feedbackAuthor"] = FEEDBACK[j["title"]]
                added.append(j["title"])
        old_image = (d.get("promo") or {}).get("image", "")
        d["promo"] = {**SALE, "image": SALE["image"] if os.path.exists(_demo(SALE["image"])) else old_image}
        updates = d["site"]["home"]["updates"]
        if UPDATE_LINE not in updates:
            d["site"]["home"]["updates"] = [UPDATE_LINE] + updates[:11]
        return added

    added = update_db(mutate)
    print("\nFeedback added to:", ", ".join(added) if added else "none (already had feedback, or not found)")
    print("Promotion set to: Year-End Sale (shown on the home page).")
    print('"Latest from the atelier" now starts with the Year-End Sale line.')
    print(f"Backup of the previous data: {DB_FILE}.before-examples")


def _demo(url):
    return os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "static", url.lstrip("/"))


if __name__ == "__main__":
    main()
