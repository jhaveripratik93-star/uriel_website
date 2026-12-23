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
    const name = clip(form.get("name"), 40);
    if (!name) return fail("Please enter a category name.");
    added = await saveImages([form.get("image")], 1);
    const removing = form.get("removeImage") === "on";

    let oldImage = "";
    const result = await updateDb((db) => {
      const c = db.categories.find((x) => x.slug === params.slug);
      if (!c) return "Category not found.";
      oldImage = added[0] || removing ? c.image : "";
      c.name = name;
      c.description = clip(form.get("description"), 600);
      c.image = added[0] || (removing ? "" : c.image);
      return "";
    });
    if (result) {
      await deleteUploads(added);
      return fail(result);
    }
    if (oldImage) await deleteUploads([oldImage]);
    return NextResponse.json({ ok: true });
  } catch (e) {
    await deleteUploads(added);
    return fail(e.message || "Something went wrong.");
  }
}

export async function DELETE(_req, { params }) {
  if (!isAdmin()) return fail("Unauthorized", 401);
  const result = await updateDb((db) => {
    const i = db.categories.findIndex((x) => x.slug === params.slug);
    if (i < 0) return { error: "Category not found.", status: 404 };
    if (db.items.some((it) => it.category === params.slug)) {
      return { error: "Move or delete this category's items first.", status: 400 };
    }
    if (db.categories.length <= 1) return { error: "Keep at least one category.", status: 400 };
    return { image: db.categories.splice(i, 1)[0].image };
  });
  if (result.error) return fail(result.error, result.status);
  if (result.image) await deleteUploads([result.image]);
  return NextResponse.json({ ok: true });
}
