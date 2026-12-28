/** Resolve a blog cover URL from the API payload or a raw string. */
export function blogCoverUrl(source) {
  if (!source) return "";
  const raw = typeof source === "string"
    ? source
    : (source.cover_image_url || source.cover_image || source.image_url || "");
  if (typeof raw !== "string") {
    if (raw && typeof raw === "object") {
      return String(raw.publicUrl || raw.public_url || raw.url || "").trim();
    }
    return "";
  }
  return raw.trim();
}

/** Read the public URL returned by POST /admin/blog/upload-image. */
export function uploadedBlogImageUrl(json) {
  if (!json || typeof json !== "object") return "";
  return blogCoverUrl(json.url || json.cover_image_url || json.public_url || json.publicUrl || "");
}
