import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { updateDb, saveImages, deleteUploads } from "@/lib/db";
import { clip, slugify } from "@/lib/validate";

export async function POST(req) {
  if (!isAdmin()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let images = [];
  try {
    const form = await req.formData();
    const name = clip(form.get("name"), 40);
    const base = slugify(name);
    if (!name || !base) return NextResponse.json({ error: "Please enter a category name." }, { status: 400 });
    images = await saveImages([form.get("image")], 1);

    const error = await updateDb((db) => {
      if (db.categories.length >= 12) return "You can have at most 12 categories.";
      let slug = base;
      for (let n = 2; db.categories.some((c) => c.slug === slug); n++) slug = `${base}-${n}`;
      db.categories.push({ slug, name, description: clip(form.get("description"), 600), image: images[0] || "" });
      return "";
    });
    if (error) {
      await deleteUploads(images);
      return NextResponse.json({ error }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    await deleteUploads(images);
    return NextResponse.json({ error: e.message || "Something went wrong." }, { status: 400 });
  }
}
