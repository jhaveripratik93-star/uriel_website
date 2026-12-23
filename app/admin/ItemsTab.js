"use client";
import { useState } from "react";
import ItemCard from "@/components/ItemCard";
import { useAdminApi, Notice } from "./useAdminApi";

function ItemForm({ categories, item, busy, submitLabel, onSubmit, onCancel }) {
  const [v, setV] = useState({
    title: item?.title || "",
    category: item?.category || categories[0]?.slug || "",
    description: item?.description || "",
    isNew: item?.isNew ?? true,
    festive: item?.festive ?? false,
    spin: item?.spin ?? false,
  });
  const [previews, setPreviews] = useState([]);
  const set = (k) => (e) => setV((p) => ({ ...p, [k]: e.target.value }));
  const flag = (k) => (e) => setV((p) => ({ ...p, [k]: e.target.checked }));
  const onFiles = (e) =>
    setPreviews([...e.target.files].filter((f) => f.type.startsWith("image/")).map((f) => URL.createObjectURL(f)));

  const uid = item ? `e-${item.id}` : "new";
  const categoryName = categories.find((c) => c.slug === v.category)?.name;

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label htmlFor={`${uid}-title`} className="label">Name *</label>
          <input id={`${uid}-title`} name="title" required maxLength={100} value={v.title} onChange={set("title")} className="field" />
        </div>
        <div>
          <label htmlFor={`${uid}-cat`} className="label">Category *</label>
          <select id={`${uid}-cat`} name="category" value={v.category} onChange={set("category")} className="field">
            {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label htmlFor={`${uid}-desc`} className="label">Text shown to visitors</label>
        <textarea id={`${uid}-desc`} name="description" rows={3} maxLength={800} value={v.description} onChange={set("description")} className="field" placeholder="Metal, stones, what makes this piece special…" />
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" name="isNew" checked={v.isNew} onChange={flag("isNew")} /> Show in New arrivals</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="festive" checked={v.festive} onChange={flag("festive")} /> Show in Festive collection</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="spin" checked={v.spin} onChange={flag("spin")} /> Photos are a 360° turntable sequence</label>
      </div>
      {v.spin && <p className="text-xs text-forest-700">Upload the photos in order, taken all the way around the piece (at least 8 works best). Visitors can then drag to spin it.</p>}

      <div>
        <label htmlFor={`${uid}-img`} className="label">{item ? "Add more photos" : "Photos *"} (up to 8 at a time, JPG/PNG/WebP, 8 MB each)</label>
        <input id={`${uid}-img`} name="images" type="file" multiple required={!item} accept="image/jpeg,image/png,image/webp" onChange={onFiles} className="field" />
      </div>

      {item && (
        <fieldset>
          <legend className="label">Current photos (tick to remove)</legend>
          <div className="flex flex-wrap gap-3">
            {item.images.map((src, n) => (
              <label key={src} className="block text-center text-xs">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={`Photo ${n + 1}`} className="h-16 w-16 object-cover" />
                <input type="checkbox" name="removeImages" value={src} className="mt-1" aria-label={`Remove photo ${n + 1}`} />
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className="btn-green">{busy ? "Saving…" : submitLabel}</button>
        {onCancel && <button type="button" onClick={onCancel} className="btn-outline">Cancel</button>}
      </div>

      {!item && (
        <div className="mt-6 border border-peacock-500">
          <p className="bg-peacock-500 px-4 py-2 text-xs uppercase tracking-[0.25em] text-ivory-50">Live preview <span className="opacity-70">(not saved until you click the button)</span></p>
          <div className="max-w-xs bg-ivory-100 p-4">
            <ItemCard item={{ ...v, id: "preview", images: previews }} categoryName={categoryName} />
            {previews.length === 0 && <p className="mt-2 text-xs text-forest-700">Choose photos to see them here.</p>}
          </div>
        </div>
      )}
    </form>
  );
}

export default function ItemsTab({ items, categories }) {
  const { call, run, msg, busy } = useAdminApi();
  const [editing, setEditing] = useState(null);
  const [formKey, setFormKey] = useState(0);
  const nameOf = (slug) => categories.find((c) => c.slug === slug)?.name || slug;

  async function create(e) {
    e.preventDefault();
    const body = new FormData(e.currentTarget);
    if (await run(() => call("/api/admin/items", { method: "POST", body }), "Item added to the website.")) setFormKey((k) => k + 1);
  }
  async function save(e, id) {
    e.preventDefault();
    const body = new FormData(e.currentTarget);
    if (await run(() => call(`/api/admin/items/${id}`, { method: "PUT", body }), "Item updated.")) setEditing(null);
  }
  const remove = (it) =>
    confirm(`Remove "${it.title}" from the website?`) && run(() => call(`/api/admin/items/${it.id}`, { method: "DELETE" }), "Item removed.");

  return (
    <div className="mt-6 space-y-10">
      <section aria-labelledby="add-item">
        <h2 id="add-item" className="font-serif text-2xl">Add a piece</h2>
        <p className="mb-4 text-sm text-forest-800">Pieces appear in their category under Collections. Tick New or Festive to also show them on those pages (new ones also appear on the home page).</p>
        <ItemForm key={formKey} categories={categories} busy={busy} submitLabel="Add to website" onSubmit={create} />
        <Notice msg={msg} />
      </section>

      <section aria-labelledby="all-items">
        <h2 id="all-items" className="font-serif text-2xl">All pieces ({items.length})</h2>
        <div className="mt-4 space-y-3">
          {items.length === 0 && <p className="text-forest-800">No pieces yet.</p>}
          {items.map((it) => (
            <article key={it.id} className="border border-forest-700/30 bg-ivory-50 p-4">
              <div className="flex flex-wrap items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={it.images[0]} alt="" className="h-16 w-16 object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="font-serif text-xl">{it.title}</p>
                  <p className="text-sm text-forest-800">
                    {nameOf(it.category)} · {it.images.length} {it.images.length === 1 ? "photo" : "photos"}
                    {it.isNew && " · New"}{it.festive && " · Festive"}{it.spin && " · 360°"}
                  </p>
                </div>
                <div className="flex gap-5 text-xs uppercase tracking-[0.15em]">
                  <button onClick={() => setEditing(editing === it.id ? null : it.id)} className="underline" aria-expanded={editing === it.id}>{editing === it.id ? "Close" : "Edit"}</button>
                  <button onClick={() => remove(it)} className="text-red-700 underline">Remove</button>
                </div>
              </div>
              {editing === it.id && (
                <div className="mt-4 border-t border-forest-700/20 pt-4">
                  <ItemForm categories={categories} item={it} busy={busy} submitLabel="Save changes" onSubmit={(e) => save(e, it.id)} onCancel={() => setEditing(null)} />
                </div>
              )}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
