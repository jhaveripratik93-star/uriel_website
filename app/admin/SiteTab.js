"use client";
import { useAdminApi, Notice } from "./useAdminApi";

function Field({ id, label, children, hint }) {
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      {children}
      {hint && <p className="mt-1 text-xs text-forest-700">{hint}</p>}
    </div>
  );
}

export default function SiteTab({ site }) {
  const { call, run, msg, busy } = useAdminApi();
  const { home, about, shop } = site;

  function onSubmit(e) {
    e.preventDefault();
    const body = new FormData(e.currentTarget);
    return run(() => call("/api/admin/site", { method: "POST", body }), "Saved. Open the live site to see the changes.");
  }

  return (
    <form onSubmit={onSubmit} key={JSON.stringify(site)} className="mt-6 space-y-10">
      <fieldset className="space-y-4">
        <legend className="font-serif text-2xl">Home page (left side)</legend>
        <p className="text-sm text-forest-800">The information beside the &quot;New Designs&quot; slider at the top of the home page.</p>
        <Field id="home_eyebrow" label="Small label">
          <input id="home_eyebrow" name="home_eyebrow" maxLength={60} defaultValue={home.eyebrow} className="field" />
        </Field>
        <Field id="home_headline" label="Headline *" hint="A comma splits the headline into two lines, e.g. “Your imagination, set in diamonds.”">
          <input id="home_headline" name="home_headline" required maxLength={120} defaultValue={home.headline} className="field" />
        </Field>
        <Field id="home_text" label="Short text">
          <textarea id="home_text" name="home_text" rows={3} maxLength={400} defaultValue={home.text} className="field" />
        </Field>
        <Field id="home_updates" label="Latest updates (one per line)" hint="These scroll automatically in a box on the home page. Leave empty to hide the box.">
          <textarea id="home_updates" name="home_updates" rows={5} maxLength={2400} defaultValue={home.updates.join("\n")} className="field" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="home_ctaLabel" label="Button text">
            <input id="home_ctaLabel" name="home_ctaLabel" maxLength={30} defaultValue={home.ctaLabel} className="field" />
          </Field>
          <Field id="home_ctaLink" label="Button link" hint="Starts with / or https://">
            <input id="home_ctaLink" name="home_ctaLink" maxLength={300} defaultValue={home.ctaLink} className="field" />
          </Field>
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="font-serif text-2xl">About section (every page)</legend>
        <Field id="about_title" label="Title">
          <input id="about_title" name="about_title" maxLength={120} defaultValue={about.title} className="field" />
        </Field>
        <Field id="about_text" label="Text" hint="Leave a blank line between paragraphs.">
          <textarea id="about_text" name="about_text" rows={6} maxLength={3000} defaultValue={about.text} className="field" />
        </Field>
        <div className="flex flex-wrap items-end gap-5">
          {about.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={about.image} alt="Current about photo" className="h-16 w-16 object-cover" />
          )}
          <div className="min-w-0 flex-1">
            <Field id="about_image" label="Photo (optional)">
              <input id="about_image" name="about_image" type="file" accept="image/jpeg,image/png,image/webp" className="field" />
            </Field>
          </div>
          {about.image && <label className="flex items-center gap-2 pb-3 text-sm"><input type="checkbox" name="about_removeImage" /> Remove photo</label>}
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="font-serif text-2xl">Shop information (every page)</legend>
        <Field id="shop_name" label="Shop name">
          <input id="shop_name" name="shop_name" maxLength={100} defaultValue={shop.name} className="field" />
        </Field>
        <Field id="shop_address" label="Address">
          <textarea id="shop_address" name="shop_address" rows={3} maxLength={300} defaultValue={shop.address} className="field" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="shop_phone" label="Phone">
            <input id="shop_phone" name="shop_phone" maxLength={30} defaultValue={shop.phone} className="field" />
          </Field>
          <Field id="shop_whatsapp" label="WhatsApp number" hint="With country code, e.g. +919876543210">
            <input id="shop_whatsapp" name="shop_whatsapp" maxLength={20} defaultValue={shop.whatsapp} className="field" />
          </Field>
          <Field id="shop_email" label="Email">
            <input id="shop_email" name="shop_email" type="email" maxLength={120} defaultValue={shop.email} className="field" />
          </Field>
          <Field id="shop_instagram" label="Instagram username" hint="Without the @">
            <input id="shop_instagram" name="shop_instagram" maxLength={60} defaultValue={shop.instagram} className="field" />
          </Field>
        </div>
        <Field id="shop_hours" label="Opening hours" hint="One line per day or range.">
          <textarea id="shop_hours" name="shop_hours" rows={3} maxLength={300} defaultValue={shop.hours} className="field" />
        </Field>
        <Field id="shop_mapUrl" label="Map link" hint="A Google Maps share link, starting with https://">
          <input id="shop_mapUrl" name="shop_mapUrl" maxLength={500} defaultValue={shop.mapUrl} className="field" />
        </Field>
      </fieldset>

      <div>
        <button type="submit" disabled={busy} className="btn-green">{busy ? "Saving…" : "Save changes"}</button>
        <Notice msg={msg} />
      </div>
    </form>
  );
}
