import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { updateDb, saveImages, deleteUploads } from "@/lib/db";
import { clip, clipLines, safeLink, safeHttps } from "@/lib/validate";

export async function POST(req) {
  if (!isAdmin()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let added = [];
  try {
    const form = await req.formData();
    const get = (k, n) => clip(form.get(k), n);

    const ctaLink = get("home_ctaLink", 300);
    if (ctaLink && !safeLink(ctaLink)) {
      return NextResponse.json({ error: "Button link must start with / or https://" }, { status: 400 });
    }
    const mapUrl = get("shop_mapUrl", 500);
    if (mapUrl && !safeHttps(mapUrl)) {
      return NextResponse.json({ error: "Map link must start with https://" }, { status: 400 });
    }
    const headline = get("home_headline", 120);
    if (!headline) return NextResponse.json({ error: "Home headline is required." }, { status: 400 });

    added = await saveImages([form.get("about_image")], 1);
    const removing = form.get("about_removeImage") === "on";

    let oldImage = "";
    await updateDb((db) => {
      const prev = db.site?.about?.image || "";
      oldImage = added[0] || removing ? prev : "";
      db.site = {
        home: {
          eyebrow: get("home_eyebrow", 60),
          headline,
          text: get("home_text", 400),
          updates: clipLines(form.get("home_updates"), 200, 12),
          ctaLabel: get("home_ctaLabel", 30),
          ctaLink,
        },
        about: {
          title: get("about_title", 120),
          text: get("about_text", 3000),
          image: added[0] || (removing ? "" : prev),
        },
        shop: {
          name: get("shop_name", 100),
          address: get("shop_address", 300),
          phone: get("shop_phone", 30),
          whatsapp: get("shop_whatsapp", 20).replace(/[^\d+]/g, ""),
          email: get("shop_email", 120),
          instagram: get("shop_instagram", 60).replace(/^.*instagram\.com\//i, "").replace(/^@/, "").replace(/[^A-Za-z0-9._]/g, ""),
          hours: get("shop_hours", 300),
          mapUrl,
        },
      };
    });
    if (oldImage) await deleteUploads([oldImage]);
    return NextResponse.json({ ok: true });
  } catch (e) {
    await deleteUploads(added);
    return NextResponse.json({ error: e.message || "Something went wrong." }, { status: 400 });
  }
}
