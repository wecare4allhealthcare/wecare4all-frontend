const LOGIN = "/login?staff=hospital";

export async function hospitalFetch(url, options = {}) {
  const res = await fetch(url, { cache: "no-store", ...options });
  if (
    res.status === 401 &&
    typeof window !== "undefined" &&
    !window.location.pathname.includes("/login")
  ) {
    localStorage.removeItem("wc4a_token");
    localStorage.removeItem("wc4a_user");
    const path = `${window.location.pathname}${window.location.search}`;
    window.location.href = `${LOGIN}&redirect=${encodeURIComponent(path)}`;
    throw new Error("Session expired");
  }
  return res;
}
