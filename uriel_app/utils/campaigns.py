"""Festival campaigns: the promotion banner's end date and countdown.

The owner may give the promotion an end date (dashboard → Promotion tab). The offer then runs to the
end of that day, India time; the banner shows "Ends in 3 days" and hides itself after that day.
"""
import re
from datetime import date, datetime, timedelta, timezone

IST = timezone(timedelta(hours=5, minutes=30))
MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]


def parse_end_date(value):
    """'2026-12-31' -> '2026-12-31'; '' for empty; None if it is not a real date."""
    value = (value or "").strip()
    if not value:
        return ""
    if not re.match(r"^\d{4}-\d{2}-\d{2}$", value):
        return None
    try:
        date.fromisoformat(value)
    except ValueError:
        return None
    return value


def ends_at(promo):
    """The moment the offer ends (end of its last day, India time), or None if it has no end date."""
    d = parse_end_date((promo or {}).get("endsAt"))
    if not d:
        return None
    return datetime.fromisoformat(d).replace(tzinfo=IST) + timedelta(days=1)


def promo_is_live(promo, now=None):
    """Switched on, has a headline, and its end date (if any) has not passed."""
    if not promo or not promo.get("enabled") or not promo.get("headline"):
        return False
    end = ends_at(promo)
    return end is None or (now or datetime.now(IST)) < end


def promo_has_ended(promo, now=None):
    end = ends_at(promo)
    return bool(end) and (now or datetime.now(IST)) >= end


def end_label(promo):
    """'31 Dec 2026' for the banner text, '' if there is no end date."""
    d = parse_end_date((promo or {}).get("endsAt"))
    if not d:
        return ""
    y, m, day = (int(x) for x in d.split("-"))
    return f"{day} {MONTHS[m - 1]} {y}"


def end_iso(promo):
    """End moment for the countdown script, e.g. '2027-01-01T00:00:00+05:30'."""
    end = ends_at(promo)
    return end.isoformat() if end else ""
