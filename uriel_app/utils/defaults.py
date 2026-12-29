"""Starting values used when the owner has not written anything yet."""

DEFAULT_CATEGORIES = [
    {"slug": "rings", "name": "Rings", "description": "Solitaires, halos and bands, designed around your story.", "image": ""},
    {"slug": "earrings", "name": "Earrings", "description": "From everyday studs to statement drops, set with hand-selected diamonds.", "image": ""},
    {"slug": "chains", "name": "Chains", "description": "Delicate chains and pendants made to be worn daily and treasured for years.", "image": ""},
    {"slug": "bracelets", "name": "Bracelets", "description": "Cuffs, bangles and bracelets with a sculpted, comfortable fit.", "image": ""},
]

DEFAULT_SITE = {
    "home": {
        "eyebrow": "Custom Diamond Jewellery",
        "headline": "Your imagination, set in diamonds.",
        "text": "Tell us what you dream of. We design it, refine it with you, and craft it by hand.",
        "updates": [],
        "ctaLabel": "Request your piece",
        "ctaLink": "/request",
    },
    "about": {
        "title": "Designed by Vinay, made for you",
        "text": (
            "Uriel Diamonds is the custom jewellery studio of Vinay Jewellers. Every ring, pair of earrings, "
            "chain and bracelet starts with your idea and is shaped through Vinay's own designs, so the "
            "finished piece is truly yours."
        ),
        "image": "",
    },
    # "Meet the designer" on the home page. facts: lines like "25+ | years of craft" (shown only if given).
    "story": {
        "eyebrow": "Meet the designer",
        "title": "Every piece starts at Vinay's bench",
        "text": (
            "Uriel Diamonds is the custom jewellery studio of Vinay Jewellers. Vinay sketches every "
            "custom design himself, shares the options with you on WhatsApp or in the shop, and checks "
            "each stage until the finished piece is in your hands."
        ),
        "facts": [],
        "signature": "Vinay",
        "image": "",
    },
    # Google rating shown above the customer quotes on the home page (only if a rating is given).
    "reviews": {"googleRating": "", "googleCount": "", "googleUrl": ""},
    "shop": {
        "name": "Uriel Diamonds by Vinay Jewellers",
        "address": "",
        "phone": "",
        "whatsapp": "",
        "email": "",
        "instagram": "",
        "hours": "",
        "mapUrl": "",
    },
}

# Old "designs" used a free-text category name; map it to the category slugs.
LEGACY_CATEGORY = {"Ring": "rings", "Earrings": "earrings", "Bracelet": "bracelets", "Other": "chains"}

# Types of ornament a customer can request, and the request type that matches each category.
REQUEST_TYPES = ["Ring", "Earrings", "Chain", "Bracelet", "Other"]
TYPE_BY_SLUG = {"rings": "Ring", "earrings": "Earrings", "chains": "Chain", "bracelets": "Bracelet"}
REQUEST_STATUSES = ["new", "in-progress", "completed"]

# Budget choices on the "Request a design" form (the owner sees the chosen text in the Requests tab).
BUDGETS = ["Under ₹50,000", "₹50,000 – ₹1 lakh", "₹1 – 2.5 lakh", "Above ₹2.5 lakh", "Not sure yet"]

# What a visitor can ask to hear about in the "Get updates" card. The dashboard's Updates list
# can show and download each group, e.g. everyone interested in weddings.
INTERESTS = ["New designs", "Diwali & Dhanteras", "Weddings", "Akshaya Tritiya", "Offers & sales"]
