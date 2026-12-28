/* Google tag init (the <script> block Google gives you, moved to a file so it
   works with our Content-Security-Policy). Loaded from index.html right after
   the gtag.js <script async> line. Do not add a second Google tag anywhere. */
window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
window.gtag = gtag;

// Consent Mode: no analytics cookies until the visitor accepts the banner.
gtag("consent", "default", {
  analytics_storage: "denied",
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
});
// Returning visitor who already accepted on an earlier visit.
try {
  if (localStorage.getItem("wc4a_cookie_consent") === "accepted") {
    gtag("consent", "update", { analytics_storage: "granted" });
  }
} catch (e) { /* storage blocked — stays denied */ }

gtag("js", new Date());
var meta = document.querySelector('meta[name="ga-measurement-id"]');
var gaId = meta && meta.getAttribute("content");
// Only configure when a real ID was injected at build time (G-… / GT-… / AW-…).
if (gaId && /^(G|GT|AW)-[A-Z0-9]+$/i.test(gaId) && gaId.toUpperCase() !== "G-XXXXXXXXXX") {
  gtag("config", gaId);
}
