const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

export const LAB_REPORT_TYPES = ["application/pdf", "image/jpeg", "image/png"];
export const LAB_REPORT_ACCEPT = ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png";
export const LAB_REPORT_MAX_BYTES = 10 * 1024 * 1024;

export const isWebUrl = (url) => /^https?:\/\//i.test(url || "");

const reportEndpoint = (bookingId) => `${API}/lab-bookings/${encodeURIComponent(bookingId)}/report`;

async function request(bookingId, token, options = {}) {
  const auth = token || localStorage.getItem("wc4a_token");
  const res = await fetch(reportEndpoint(bookingId), {
    ...options,
    cache: "no-store",
    headers: { Authorization: `Bearer ${auth}` },
  });
  const json = await res.json().catch(() => ({}));
  if (res.status === 401 && typeof window !== "undefined" && !window.location.pathname.includes("/login")) {
    localStorage.removeItem("wc4a_token");
    localStorage.removeItem("wc4a_user");
    const path = window.location.pathname;
    const staff =
      path.startsWith("/admin") ? "admin" :
      path.startsWith("/lab") ? "lab" :
      null;
    const params = new URLSearchParams();
    if (staff) params.set("staff", staff);
    params.set("redirect", `${path}${window.location.search}`);
    window.location.href = `/login?${params.toString()}`;
  }
  if (!res.ok) {
    const err = new Error(typeof json.detail === "string" ? json.detail : "");
    throw err;
  }
  return json;
}

export async function fetchLabReportUrl(bookingId, token) {
  const json = await request(bookingId, token);
  if (!isWebUrl(json.url)) throw new Error("");
  return json;
}

export function uploadLabReport(bookingId, file, token) {
  const body = new FormData();
  body.append("file", file);
  return request(bookingId, token, { method: "POST", body });
}
