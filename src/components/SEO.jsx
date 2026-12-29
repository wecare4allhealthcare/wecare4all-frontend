/**
 * SEO.jsx — per-page title/meta/OG/Twitter/canonical/JSON-LD, set via
 * useEffect rather than a library like react-helmet. Every page in this
 * app already did `document.title = "..."` directly in a useEffect (you
 * can find that exact pattern in Home.jsx, AboutUs.jsx, Contact.jsx, etc)
 * — this is that same convention, extended to also set the meta tags
 * that were previously only ever set once, statically, in index.html.
 *
 * IMPORTANT — what this does and doesn't fix:
 * Google's crawler executes JavaScript before indexing, so these tags
 * genuinely help search results and rich snippets. Social link-preview
 * crawlers (WhatsApp, Facebook, LinkedIn, iMessage, etc) do NOT execute
 * JavaScript — they only ever read whatever's already in the raw HTML
 * response, which for a page like this is whatever's hardcoded in
 * index.html. So sharing a specific doctor's page or a blog post link in
 * WhatsApp will still show the same generic site preview, not that
 * page's specific title/image, no matter what this component sets.
 * Fixing that for real needs server-side rendering or per-route
 * prerendering at build time — a bigger, separate project, not something
 * this component can do from inside a client-rendered SPA. What this DOES
 * fix: accurate browser tab titles, accurate bookmarks/history entries,
 * and — the part that actually matters most here — what Google shows in
 * search results and how Google's own rich-snippet features render.
 *
 * Usage:
 *   <SEO title="About Us" description="..." />
 *   <SEO title="..." description="..." jsonLd={{ "@type": "MedicalOrganization", ... }} />
 */
import { useEffect } from "react";

const SITE_NAME = "We Care 4 'all'";
const DEFAULT_OG_IMAGE = "https://www.wecare4all.in/assets/img/logo/logo-light.png";
const SITE_URL = typeof window !== "undefined" ? window.location.origin : "https://www.wecare4all.in";
// Matches "We Care 4 'all'", "We Care 4 all", "WeCare4All" and similar.
const BRAND_IN_TITLE = /we\s*care\s*(4|for)\s*['"‘’“”]?all/i;
// Captured at module load, before any page has overwritten the tag.
// index.html currently has no keywords tag, so this is usually null.
const DEFAULT_KEYWORDS = typeof document !== "undefined"
  ? document.querySelector('meta[name="keywords"]')?.getAttribute("content") || null
  : null;

function buildTitle(title) {
  if (!title) return SITE_NAME;
  return BRAND_IN_TITLE.test(title) ? title : `${title} — ${SITE_NAME}`;
}

function setMeta(attr, key, content) {
  if (!content) return;
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function setLink(rel, href) {
  if (!href) return;
  let el = document.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

export default function SEO({
  title,
  description,
  keywords,
  image,
  path,           // e.g. "/about" — used for canonical + og:url
  type = "website",
  jsonLd,         // optional object — rendered as a <script type="application/ld+json">
  noindex = false,
}) {
  // Scroll-to-top belongs in its own effect, mount-only. It used to live
  // inside the meta-tag effect below, which re-runs whenever jsonLd
  // changes — and jsonLd is passed as an inline object literal on every
  // page that uses it (a new object every render, not memoized), so
  // React saw it as "changed" on every single re-render and re-fired
  // the whole effect, including scrollTo(0,0). In practice this meant
  // any interaction that caused a re-render (e.g. expanding an FAQ
  // accordion item) silently snapped the page back to the top.
  useEffect(() => {
    // Hash links (e.g. /home-healthcare#nursing-care) scroll themselves
    // to the matching section; snapping to the top would undo that.
    if (window.location.hash) return;
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    const fullTitle = buildTitle(title);
    document.title = fullTitle;

    if (description) setMeta("name", "description", description);
    // Don't let the previous page's keywords linger on this one.
    if (keywords || DEFAULT_KEYWORDS) setMeta("name", "keywords", keywords || DEFAULT_KEYWORDS);
    else document.querySelector('meta[name="keywords"]')?.remove();
    setMeta("name", "robots", noindex ? "noindex, nofollow" : "index, follow");

    const url = path ? `${SITE_URL}${path}` : window.location.href;
    const ogImage = image || DEFAULT_OG_IMAGE;
    const absoluteImage = /^https?:\/\//i.test(ogImage) ? ogImage : `${SITE_URL}${ogImage}`;
    setLink("canonical", url);

    // Open Graph
    setMeta("property", "og:title", fullTitle);
    setMeta("property", "og:description", description || "");
    setMeta("property", "og:type", type);
    setMeta("property", "og:url", url);
    setMeta("property", "og:site_name", SITE_NAME);
    setMeta("property", "og:image", absoluteImage);

    // Twitter Card
    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:title", fullTitle);
    setMeta("name", "twitter:description", description || "");
    setMeta("name", "twitter:image", absoluteImage);

    // JSON-LD structured data
    const existing = document.getElementById("seo-jsonld");
    if (existing) existing.remove();
    if (jsonLd) {
      const script = document.createElement("script");
      script.id = "seo-jsonld";
      script.type = "application/ld+json";
      // jsonLd can be a single schema object (existing usage — Home.jsx,
      // Doctors.jsx, etc all pass one object) OR an array of schema
      // objects (new — lets a page combine, say, its Service/Hospital
      // schema with a BreadcrumbList without needing two separate
      // <script> tags). Array form wraps in "@graph" per the standard
      // way schema.org expects multiple entities on one page; single-
      // object form is untouched, so nothing already using this prop
      // needed to change.
      const payload = Array.isArray(jsonLd)
        ? { "@context": "https://schema.org", "@graph": jsonLd }
        : { "@context": "https://schema.org", ...jsonLd };
      script.textContent = JSON.stringify(payload);
      document.head.appendChild(script);
    }

    return () => {
      const cleanup = document.getElementById("seo-jsonld");
      if (cleanup) cleanup.remove();
    };
  }, [title, description, keywords, image, path, type, jsonLd, noindex]);

  return null;
}

// Small shared helper — every page building a BreadcrumbList was about
// to hand-write the same { "@type":"ListItem", "position", "name",
// "item" } shape with an easy-to-typo absolute URL. items is
// [{ name, path }, ...] in display order (Home first); path is a
// site-relative path like "/doctors" — this prepends the real domain.
export function breadcrumbJsonLd(items) {
  return {
    "@type": "BreadcrumbList",
    "itemListElement": items.map((item, i) => ({
      "@type": "ListItem",
      "position": i + 1,
      "name": item.name,
      "item": `${SITE_URL || "https://www.wecare4all.in"}${item.path}`,
    })),
  };
}
