"""Collections (dashboard → Collections tab): add, edit, delete."""
from flask import request
from utils.auth import admin_required_json
from utils.photos import ImageError, delete_uploads, save_images
from utils.storage import update_db
from utils.validate import slugify
from .helpers import checked, fail, form, ok

from . import bp


@bp.post("/admin/categories")
@admin_required_json
def create_category():
    name = form("name", 40)
    base = slugify(name)
    if not name or not base:
        return fail("Please enter a category name.")
    try:
        images = save_images([request.files.get("image")], 1)
    except ImageError as e:
        return fail(str(e))

    def mutate(db):
        if len(db["categories"]) >= 12:
            return "You can have at most 12 categories."
        slug, n = base, 2
        while any(c["slug"] == slug for c in db["categories"]):
            slug, n = f"{base}-{n}", n + 1
        db["categories"].append(
            {"slug": slug, "name": name, "description": form("description", 600), "image": images[0] if images else ""}
        )
        return ""

    error = update_db(mutate)
    if error:
        delete_uploads(images)
        return fail(error)
    return ok()


@bp.put("/admin/categories/<slug>")
@admin_required_json
def update_category(slug):
    name = form("name", 40)
    if not name:
        return fail("Please enter a category name.")
    try:
        added = save_images([request.files.get("image")], 1)
    except ImageError as e:
        return fail(str(e))
    removing = checked("removeImage")
    old = []

    def mutate(db):
        c = next((x for x in db["categories"] if x["slug"] == slug), None)
        if not c:
            return "Category not found."
        if (added or removing) and c.get("image"):
            old.append(c["image"])
        c["name"] = name
        c["description"] = form("description", 600)
        c["image"] = added[0] if added else ("" if removing else c.get("image", ""))
        return ""

    error = update_db(mutate)
    if error:
        delete_uploads(added)
        return fail(error)
    delete_uploads(old)
    return ok()


@bp.delete("/admin/categories/<slug>")
@admin_required_json
def delete_category(slug):
    def mutate(db):
        i = next((n for n, x in enumerate(db["categories"]) if x["slug"] == slug), -1)
        if i < 0:
            return {"error": "Category not found.", "status": 404}
        if any(it.get("category") == slug for it in db["items"]):
            return {"error": "Move or delete this category's items first.", "status": 400}
        if len(db["categories"]) <= 1:
            return {"error": "Keep at least one category.", "status": 400}
        return {"image": db["categories"].pop(i).get("image", "")}

    result = update_db(mutate)
    if result.get("error"):
        return fail(result["error"], result["status"])
    delete_uploads([result["image"]])
    return ok()
