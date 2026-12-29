"""Pieces of jewellery (dashboard → Pieces tab): add, edit, remove."""
from flask import request
from utils.auth import admin_required_json
from utils.photos import ImageError, delete_uploads, save_images
from utils.storage import new_id, now_iso, read_db, update_db
from .helpers import checked, fail, files, form, ok

from . import bp


@bp.post("/admin/items")
@admin_required_json
def create_item():
    title, category = form("title", 100), form("category", 60)
    if not title:
        return fail("Title is required.")
    if not any(c["slug"] == category for c in read_db()["categories"]):
        return fail("Please choose a category.")
    try:
        images = save_images(files("images"), 8)
    except ImageError as e:
        return fail(str(e))
    if not images:
        return fail("Please add at least one photo.")
    item = {
        "id": new_id(),
        "createdAt": now_iso(),
        "title": title,
        "category": category,
        "description": form("description", 800),
        "images": images,
        "isNew": checked("isNew"),
        "festive": checked("festive"),
        "spin": checked("spin"),
    }
    try:
        update_db(lambda db: db["items"].insert(0, item))
    except Exception:
        delete_uploads(images)
        raise
    return ok()


@bp.put("/admin/items/<item_id>")
@admin_required_json
def update_item(item_id):
    title, category = form("title", 100), form("category", 60)
    if not title:
        return fail("Title is required.")
    remove = set(request.form.getlist("removeImages"))
    try:
        added = save_images(files("images"), 8)
    except ImageError as e:
        return fail(str(e))

    removed = []

    def mutate(db):
        item = next((x for x in db["items"] if x["id"] == item_id), None)
        if not item:
            return "Item not found."
        if not any(c["slug"] == category for c in db["categories"]):
            return "Please choose a category."
        kept = [u for u in item["images"] if u not in remove]
        nxt = kept + added
        if not nxt:
            return "An item needs at least one photo."
        if len(nxt) > 12:
            return "An item can have at most 12 photos."
        removed.extend(u for u in item["images"] if u in remove)
        item.update(
            title=title,
            category=category,
            description=form("description", 800),
            isNew=checked("isNew"),
            festive=checked("festive"),
            spin=checked("spin"),
            images=nxt,
        )
        return ""

    try:
        error = update_db(mutate)
    except Exception:
        delete_uploads(added)
        raise
    if error:
        delete_uploads(added)
        return fail(error)
    delete_uploads(removed)
    return ok()


@bp.delete("/admin/items/<item_id>")
@admin_required_json
def delete_item(item_id):
    def mutate(db):
        for i, x in enumerate(db["items"]):
            if x["id"] == item_id:
                return db["items"].pop(i)["images"]
        return None

    images = update_db(mutate)
    if images is None:
        return fail("Not found", 404)
    delete_uploads(images)
    return ok()
