// Small input helpers shared by the API routes.

export const clip = (v, n) => String(v ?? "").trim().slice(0, n);

export const clipLines = (v, perLine, maxLines) =>
  String(v ?? "")
    .split(/\r?\n/)
    .map((s) => s.trim().slice(0, perLine))
    .filter(Boolean)
    .slice(0, maxLines);

// Site-relative path or https link only (blocks javascript:, data:, protocol-relative, etc.)
export const safeLink = (v) => (/^(\/(?!\/)|https:\/\/)/.test(v) ? v : "");
export const safeHttps = (v) => (/^https:\/\//.test(v) ? v : "");

export const slugify = (s) =>
  String(s)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
