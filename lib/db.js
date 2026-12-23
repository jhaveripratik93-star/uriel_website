import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import sharp from "sharp";
import { DEFAULT_CATEGORIES, DEFAULT_SITE, LEGACY_CATEGORY } from "./defaults";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");

const EMPTY = { requests: [], journeys: [], promo: null, categories: [], items: [], site: null };

async function ensure() {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  try {
    await fs.access(DB_FILE);
  } catch {
    await fs.writeFile(DB_FILE, JSON.stringify(EMPTY, null, 2));
  }
}

// Simple serialized write queue so concurrent requests don't corrupt the file.
let queue = Promise.resolve();

export async function readDb() {
  await ensure();
  const parsed = JSON.parse(await fs.readFile(DB_FILE, "utf8"));
  const db = { ...EMPTY, ...parsed };

  if (!db.categories?.length) db.categories = DEFAULT_CATEGORIES.map((c) => ({ ...c }));
  if (!Array.isArray(db.items)) db.items = [];

  // Upgrade data saved by the older version, which had a flat list of "designs".
  if (parsed.designs?.length && db.items.length === 0) {
    db.items = parsed.designs.map((d) => ({
      id: d.id,
      createdAt: d.createdAt,
      title: d.title,
      category: LEGACY_CATEGORY[d.category] || "rings",
      description: d.description || "",
      images: [d.image],
      isNew: true,
      festive: false,
      spin: false,
    }));
  }
  delete db.designs;

  const s = parsed.site || {};
  db.site = {
    home: { ...DEFAULT_SITE.home, ...s.home },
    about: { ...DEFAULT_SITE.about, ...s.about },
    shop: { ...DEFAULT_SITE.shop, ...s.shop },
  };
  return db;
}

export function updateDb(mutator) {
  const run = queue.then(async () => {
    const db = await readDb();
    const result = await mutator(db);
    await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2));
    return result;
  });
  queue = run.catch(() => {});
  return run;
}

export const newId = () => crypto.randomUUID();

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 8 * 1024 * 1024;

// Every photo the owner uploads is stored at one fixed size, so pictures look the same everywhere.
// 4:3 matches the photo frames used across the site.
export const IMAGE_WIDTH = 1600;
export const IMAGE_HEIGHT = 1200;
// Customers' reference photos are only shrunk, never cropped, so no detail of their idea is lost.
const REFERENCE_MAX = 2000;

async function processImage(buffer, crop) {
  const img = sharp(buffer, { failOn: "error" })
    .rotate() // apply the phone's orientation flag before resizing
    .flatten({ background: "#ffffff" }); // transparent PNGs get a white background
  const sized = crop
    ? img.resize(IMAGE_WIDTH, IMAGE_HEIGHT, { fit: "cover", position: sharp.strategy.attention })
    : img.resize(REFERENCE_MAX, REFERENCE_MAX, { fit: "inside", withoutEnlargement: true });
  // Re-encoding also drops EXIF data such as the GPS location of the photo.
  return sized.jpeg({ quality: 85, mozjpeg: true }).toBuffer();
}

/**
 * Saves uploaded image Files as JPEGs and returns their public URLs. Throws on invalid files.
 * crop: true (default) crops and resizes to exactly IMAGE_WIDTH x IMAGE_HEIGHT.
 *       false only shrinks large photos (used for customers' reference photos).
 */
export async function saveImages(files, max = 8, { crop = true } = {}) {
  await ensure();
  const valid = files.filter((f) => f && typeof f === "object" && f.size > 0);
  if (valid.length > max) throw new Error(`Please upload at most ${max} images.`);
  for (const f of valid) {
    if (!ALLOWED.has(f.type)) throw new Error("Only JPG, PNG or WebP images are allowed.");
    if (f.size > MAX_BYTES) throw new Error("Each image must be under 8 MB.");
  }
  const urls = [];
  for (const f of valid) {
    let out;
    try {
      out = await processImage(Buffer.from(await f.arrayBuffer()), crop);
    } catch {
      await deleteUploads(urls);
      throw new Error(`"${String(f.name || "image").slice(0, 60)}" could not be read as a photo.`);
    }
    const name = `${crypto.randomUUID()}.jpg`;
    await fs.writeFile(path.join(UPLOAD_DIR, name), out);
    urls.push(`/api/uploads/${name}`);
  }
  return urls;
}

export async function deleteUploads(urls = []) {
  for (const u of urls) {
    const name = u.split("/").pop();
    if (/^[a-f0-9-]+\.(jpg|png|webp)$/.test(name)) {
      await fs.rm(path.join(UPLOAD_DIR, name), { force: true });
    }
  }
}
