import { useEffect, useRef, useState } from "react";

/**
 * CookieConsentBanner.jsx — Aug 2026, client request (visitor tracking).
 *
 * Google Analytics, Google Tag Manager, and first-party conversion events
 * stay off until the visitor presses Accept. Scripts load only when
 * `wc4a_cookie_consent` is "accepted".
 *
 * Mounted once in App.jsx, above the router, so it's present on every
 * page and the consent decision only has to be made once per browser.
 *
 * Needs VITE_GA_MEASUREMENT_ID set (Render → Environment) to the
 * client's Google tag ID (G-XXXXXXXXXX) — until it's set the tag does not
 * configure and this banner is a harmless no-op.
 */

const CONSENT_KEY = "wc4a_cookie_consent"; // "accepted" | "declined"

function loadGtm() {
  if (typeof document === "undefined" || document.getElementById("wc4a-gtm")) return;
  const script = document.createElement("script");
  script.id = "wc4a-gtm";
  script.src = "/gtm-init.js";
  document.head.appendChild(script);
}

function loadGoogleAnalytics() {
  if (typeof document === "undefined" || document.getElementById("wc4a-gtag")) return;
  const meta = document.querySelector('meta[name="ga-measurement-id"]');
  const gaId = meta && meta.getAttribute("content");
  if (!gaId || gaId.includes("%") || !/^(G|GT|AW)-[A-Z0-9]+$/i.test(gaId)) return;
  const tag = document.createElement("script");
  tag.id = "wc4a-gtag";
  tag.async = true;
  tag.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
  document.head.appendChild(tag);
  const init = document.createElement("script");
  init.id = "wc4a-gtag-init";
  init.src = "/gtag-init.js";
  document.head.appendChild(init);
}

function loadTracking() {
  loadGoogleAnalytics();
  loadGtm();
}

function setAnalyticsConsent(granted) {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  window.gtag("consent", "update", { analytics_storage: granted ? "granted" : "denied" });
}

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const existing = localStorage.getItem(CONSENT_KEY);
    if (existing === "accepted") {
      loadTracking();
      setAnalyticsConsent(true);
    } else if (existing !== "declined") {
      setVisible(true); // no choice made yet
    }
  }, []);

  // Lets floating buttons (CallFloatButton) move above the banner.
  const bannerRef = useRef(null);
  useEffect(() => {
    const el = bannerRef.current;
    if (!visible || !el) return undefined;
    const root = document.documentElement.style;
    const publish = () => root.setProperty("--wc-cookie-offset", `${Math.ceil(el.getBoundingClientRect().height)}px`);
    publish();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(publish) : null;
    if (observer) observer.observe(el);
    window.addEventListener("resize", publish);
    return () => {
      if (observer) observer.disconnect();
      window.removeEventListener("resize", publish);
      root.removeProperty("--wc-cookie-offset");
    };
  }, [visible]);

  const accept = () => {
    localStorage.setItem(CONSENT_KEY, "accepted");
    loadTracking();
    setAnalyticsConsent(true);
    setVisible(false);
  };
  const decline = () => {
    localStorage.setItem(CONSENT_KEY, "declined");
    setAnalyticsConsent(false);
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div ref={bannerRef} role="dialog" aria-label="Cookie consent" style={{
      position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 99998,
      background: "#fff", borderTop: "1.5px solid var(--wc-border, #e2e8f0)",
      boxShadow: "0 -8px 30px rgba(18,59,74,.12)",
      padding: "16px 20px", display: "flex", alignItems: "center",
      gap: "16px", flexWrap: "wrap", justifyContent: "space-between",
    }}>
      <p style={{
        flex: "1 1 260px", margin: 0, fontFamily: "'Inter',sans-serif",
        fontSize: "13px", color: "var(--wc-navy, #16324A)", lineHeight: 1.55,
      }}>
        We use cookies to understand how visitors use our site and to
        improve your experience. We don't use them for advertising.{" "}
        <a href="/cookie-policy" style={{ color: "var(--wc-green, #5B9E32)", fontWeight: 600 }}>Cookie Policy</a>
      </p>
      <div style={{ display: "flex", gap: "10px", flexShrink: 0 }}>
        <button onClick={decline} style={{
          padding: "9px 18px", borderRadius: "9px",
          border: "1.5px solid var(--wc-border, #e2e8f0)",
          background: "var(--wc-warm-white, #FAFAF7)", color: "var(--wc-muted, #6b7688)",
          fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: "13px", cursor: "pointer",
        }}>
          Decline
        </button>
        <button onClick={accept} style={{
          padding: "9px 20px", borderRadius: "9px", border: "none",
          background: "linear-gradient(135deg,var(--wc-green,#5B9E32),var(--wc-green-dark,#3f7020))",
          color: "#fff", fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: "13px", cursor: "pointer",
        }}>
          Accept
        </button>
      </div>
    </div>
  );
}
