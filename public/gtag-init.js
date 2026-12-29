/* Google tag init. Loaded only after the visitor accepts cookies
   (CookieConsentBanner.jsx). Do not add a second Google tag anywhere. */
window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
window.gtag = gtag;

gtag("consent", "default", {
  analytics_storage: "denied",
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
});
try {
  if (localStorage.getItem("wc4a_cookie_consent") === "accepted") {
    gtag("consent", "update", { analytics_storage: "granted" });
  }
} catch (e) { /* storage blocked — stays denied */ }

gtag("js", new Date());
var meta = document.querySelector('meta[name="ga-measurement-id"]');
var gaId = meta && meta.getAttribute("content");
if (gaId && /^(G|GT|AW)-[A-Z0-9]+$/i.test(gaId) && gaId.toUpperCase() !== "G-XXXXXXXXXX") {
  gtag("config", gaId);
}
