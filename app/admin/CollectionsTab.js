"use client";
import { useState } from "react";
import { useAdminApi, Notice } from "./useAdminApi";

function CategoryForm({ category, count, busy, onSubmit, onDelete, submitLabel }) {
  const uid = category ? `c-${category.slug}` : "c-new";
  return (
    <form onSubmit={onSubmit} className="space-y-4 border border-forest-700/30 bg-ivory-50 p-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor={`${uid}-name`} className="label">Name *</label>
          <input id={`${uid}-name`} name="name" required maxLength={40} defaultValue={category?.name || ""} className="field" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={`${uid}-desc`} className="label">Text shown at the top of this category</label>
          <textarea id={`${uid}-desc`} name="description" rows={2} maxLength={600} defaultValue={category?.description || ""} className="field" />
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-5">
        {category?.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={category.image} alt={`${category.name} cover`} className="h-16 w-16 object-cover" />
        )}
        <div className="min-w-0 flex-1">
          <label htmlFor={`${uid}-img`} className="label">Cover photo (optional, otherwise the first piece is used)</label>
          <input id={`${uid}-img`} name="image" type="file" accept="image/jpeg,image/png,image/webp" className="field" />
        </div>
        {category?.image && (
          <label className="flex items-center gap-2 pb-3 text-sm"><input type="checkbox" name="removeImage" /> Remove cover</label>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={busy} className="btn-green">{busy ? "Saving…" : submitLabel}</button>
        {category && (
          <>
            <span className="text-sm text-forest-800">{count} {count === 1 ? "piece" : "pieces"}</span>
            <button type="button" onClick={onDelete} className="text-xs uppercase tracking-[0.15em] text-red-700 underline">Delete category</button>
          </>
        )}
      </div>
    </form>
  );
}

export default function CollectionsTab({ categories, items }) {
  const { call, run, msg, busy } = useAdminApi();
  const [formKey, setFormKey] = useState(0);

  async function add(e) {
    e.preventDefault();
    const body = new FormData(e.currentTarget);
    if (await run(() => call("/api/admin/categories", { method: "POST", body }), "Category added.")) setFormKey((k) => k + 1);
  }
  const save = (e, slug) => {
    e.preventDefault();
    const body = new FormData(e.currentTarget);
    return run(() => call(`/api/admin/categories/${slug}`, { method: "PUT", body }), "Category saved.");
  };
  const remove = (c) =>
    confirm(`Delete the "${c.name}" category?`) && run(() => call(`/api/admin/categories/${c.slug}`, { method: "DELETE" }), "Category deleted.");

  return (
    <div className="mt-6 space-y-8">
      <p className="text-sm text-forest-800">These are the categories on the Collections page. Edit the text visitors see at the top of each one.</p>
      <Notice msg={msg} />
      <div className="space-y-4">
        {categories.map((c) => (
          <CategoryForm
            key={`${c.slug}-${c.name}-${c.image}-${c.description}`}
            category={c}
            count={items.filter((i) => i.category === c.slug).length}
            busy={busy}
            submitLabel="Save"
            onSubmit={(e) => save(e, c.slug)}
            onDelete={() => remove(c)}
          />
        ))}
      </div>
      <section aria-labelledby="add-cat">
        <h2 id="add-cat" className="mb-3 font-serif text-2xl">Add a category</h2>
        <CategoryForm key={formKey} busy={busy} submitLabel="Add category" onSubmit={add} />
      </section>
    </div>
  );
}
