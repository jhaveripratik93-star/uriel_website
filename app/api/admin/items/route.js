import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { readDb, updateDb, newId, saveImages, deleteUploads } from "@/lib/db";
import { clip } from "@/lib/validate";

export async function POST(req) {
  if (!isAdmin()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let images = [];
  try {
    const form = await req.formData();
    const title = clip(form.get("title"), 100);
    const category = clip(form.get("category"), 60);
    if (!title) return NextResponse.json({ error: "Title is required." }, { status: 400 });

    const db = await readDb();
    if (!db.categories.some((c) => c.slug === category)) {
      return NextResponse.json({ error: "Please choose a category." }, { status: 400 });
    }

    images = await saveImages(form.getAll("images"), 8);
    if (!images.length) return NextResponse.json({ error: "Please add at least one photo." }, { status: 400 });

    await updateDb((d) => {
      d.items.unshift({
        id: newId(),
        createdAt: new Date().toISOString(),
        title,
        category,
        description: clip(form.get("description"), 800),
        images,
        isNew: form.get("isNew") === "on",
        festive: form.get("festive") === "on",
        spin: form.get("spin") === "on",
      });
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    await deleteUploads(images);
    return NextResponse.json({ error: e.message || "Something went wrong." }, { status: 400 });
  }
}
