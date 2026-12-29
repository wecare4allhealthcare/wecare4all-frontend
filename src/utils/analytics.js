/**
 * First-party + Google Analytics / GTM conversion hooks.
 * Safe to call even when gtag/GTM is blocked or consent was declined.
 */
const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

function analyticsAllowed() {
  try {
    return typeof window !== "undefined" && localStorage.getItem("wc4a_cookie_consent") === "accepted";
  } catch {
    return false;
  }
}

export function trackEvent(eventName, params = {}) {
  if (!analyticsAllowed()) return;
  try {
    if (typeof window !== "undefined") {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: eventName, ...params });
      if (typeof window.gtag === "function") {
        window.gtag("event", eventName, params);
      }
    }
  } catch { /* analytics must never break the click/submit */ }

  try {
    fetch(`${API}/analytics/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event_name: eventName,
        page_path: typeof window !== "undefined" ? window.location.pathname : "",
        meta: params,
      }),
      keepalive: true,
    }).catch(() => {});
  } catch { /* ignore */ }
}

export function trackWhatsAppClick(source = "float") {
  trackEvent("whatsapp_click", { source });
}

export function trackPhoneClick(source = "float") {
  trackEvent("phone_click", { source });
}

export function trackEnquirySubmit(source = "contact") {
  trackEvent("enquiry_submit", { source });
}

export function trackAppointmentBook(source = "doctors") {
  trackEvent("appointment_book", { source });
}
