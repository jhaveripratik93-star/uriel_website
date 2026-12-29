"""For search engines: /robots.txt (what they may read) and /sitemap.xml (every public page,
including one page per piece). Google Search Console can be given https://urieldiamond.in/sitemap.xml."""
from xml.sax.saxutils import escape

from flask import Blueprint, Response

from utils.seo import absolute_url, piece_url
from utils.storage import read_db

bp = Blueprint("seo", __name__)


@bp.route("/robots.txt")
def robots():
    lines = [
        "User-agent: *",
        "Disallow: /admin",
        "Disallow: /api/",
        "Allow: /api/uploads/",
        f"Sitemap: {absolute_url('/sitemap.xml')}",
        "",
    ]
    return Response("\n".join(lines), mimetype="text/plain", headers={"Cache-Control": "public, max-age=86400"})


@bp.route("/sitemap.xml")
def sitemap():
    db = read_db()
    pages = [("/", None), ("/collections", None), ("/arrivals", None), ("/transformations", None), ("/request", None)]
    pages += [(f"/collections/{c['slug']}", None) for c in db["categories"]]
    pages += [(piece_url(i), (i.get("createdAt") or "")[:10]) for i in db["items"]]
    rows = []
    for path, modified in pages:
        last = f"<lastmod>{escape(modified)}</lastmod>" if modified else ""
        rows.append(f"  <url><loc>{escape(absolute_url(path))}</loc>{last}</url>")
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "\n".join(rows) + "\n</urlset>\n"
    )
    return Response(xml, mimetype="application/xml", headers={"Cache-Control": "public, max-age=3600"})
