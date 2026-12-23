import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { updateDb, saveImages, deleteUploads } from "@/lib/db";
import { clip } from "@/lib/validate";

const fail = (error, status = 400) => NextResponse.json({ error }, { status });

export async function PUT(req, { params }) {
  if (!isAdmin()) return fail("Unauthorized", 401);
  let added = [];
  try {
    const form = await req.formData();
    const title = clip(form.get("title"), 100);
    if (!title) return fail("Title is required.");
    const category = clip(form.get("category"), 60);
    const remove = form.getAll("removeImages").map(String);
    added = await saveImages(form.getAll("images"), 8);

    let removedFiles = [];
    const result = await updateDb((db) => {
      const item = db.items.find((x) => x.id === params.id);
      if (!item) return "Item not found.";
      if (!db.categories.some((c) => c.slug === category)) return "Please choose a category.";
      const next = [...item.images.filter((u) => !remove.includes(u)), ...added];
      if (next.length === 0) return "An item needs at least one photo.";
      if (next.length > 12) return "An item can have at most 12 photos.";
      removedFiles = item.images.filter((u) => remove.includes(u));
      Object.assign(item, {
        title,
        category,
        description: clip(form.get("description"), 800),
        isNew: form.get("isNew") === "on",
        festive: form.get("festive") === "on",
        spin: form.get("spin") === "on",
        images: next,
      });
      return "";
    });

    if (result) {
      await deleteUploads(added);
      return fail(result);
    }
    await deleteUploads(removedFiles);
    return NextResponse.json({ ok: true });
  } catch (e) {
    await deleteUploads(added);
    return fail(e.message || "Something went wrong.");
  }
}

export async function DELETE(_req, { params }) {
  if (!isAdmin()) return fail("Unauthorized", 401);
  const files = await updateDb((db) => {
    const i = db.items.findIndex((x) => x.id === params.id);
    if (i < 0) return null;
    return db.items.splice(i, 1)[0].images;
  });
  if (!files) return fail("Not found", 404);
  await deleteUploads(files);
  return NextResponse.json({ ok: true });
}
