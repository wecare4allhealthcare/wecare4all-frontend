const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

let inflight = null;

function clearSession() {
  localStorage.removeItem("wc4a_token");
  localStorage.removeItem("wc4a_user");
  localStorage.removeItem("wc4a_login_portal");
}

/**
 * A 401 from a dashboard call is not enough to log someone out.
 * Confirm with GET /auth/me first. Network errors and 5xx keep the
 * cached session so a cold start or brief outage cannot sign users out.
 * Returns true when the session was cleared.
 */
export async function logoutIfSessionInvalid(onInvalid) {
  const token = localStorage.getItem("wc4a_token");
  if (!token) {
    onInvalid?.();
    return true;
  }

  if (!inflight) {
    inflight = fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }).finally(() => {
      inflight = null;
    });
  }

  try {
    const res = await inflight;
    if (res.status === 401) {
      clearSession();
      onInvalid?.();
      return true;
    }
    return false;
  } catch {
    return false;
  }
}
