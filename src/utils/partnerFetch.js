const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

function staffLoginForPath(path) {
  if (path.startsWith("/pharmacy")) return "pharmacy";
  if (path.startsWith("/lab")) return "lab";
  return null;
}

// Pharmacy/lab dashboards still use raw fetch(), so an expired token
// used to leave the portal looking empty. Match api.js: clear the
// session and send staff back to the matching login.
export async function partnerFetch(url, options = {}) {
  const token = localStorage.getItem("wc4a_token");
  const headers = { ...(options.headers || {}) };
  if (token && !headers.Authorization && !headers.authorization) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(url.startsWith("http") ? url : `${API}${url}`, {
    cache: "no-store",
    ...options,
    headers,
  });
  if (res.status === 401 && typeof window !== "undefined" && !window.location.pathname.includes("/login")) {
    localStorage.removeItem("wc4a_token");
    localStorage.removeItem("wc4a_user");
    const path = `${window.location.pathname}${window.location.search}`;
    const params = new URLSearchParams();
    const staff = staffLoginForPath(window.location.pathname);
    if (staff) params.set("staff", staff);
    params.set("redirect", path);
    window.location.href = `/login?${params.toString()}`;
  }
  return res;
}
