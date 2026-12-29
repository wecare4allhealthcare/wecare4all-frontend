import { fetchWithRetry } from "../../utils/fetchRetry";
import { logoutIfSessionInvalid } from "../../utils/sessionGuard";

const LOGIN = "/login?staff=hospital";

export async function hospitalFetch(url, options = {}) {
  const res = await fetchWithRetry(url, { cache: "no-store", ...options });
  if (
    res.status === 401 &&
    typeof window !== "undefined" &&
    !window.location.pathname.includes("/login")
  ) {
    const cleared = await logoutIfSessionInvalid(() => {
      const path = `${window.location.pathname}${window.location.search}`;
      window.location.href = `${LOGIN}&redirect=${encodeURIComponent(path)}`;
    });
    if (cleared) throw new Error("Session expired");
  }
  return res;
}
