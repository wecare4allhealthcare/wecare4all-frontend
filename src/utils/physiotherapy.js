export const PHYSIO_API = `${import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1"}/physiotherapy`;

// Historical bookings may still be "online"; public physiotherapy is in-person only.
export const SESSION_TYPES = [
  { id: "online", label: "Online", icon: "🎥" },
  { id: "clinic", label: "Clinic", icon: "🏥" },
  { id: "home_visit", label: "Home Visit", icon: "🏠" },
];

export const PUBLIC_SESSION_TYPES = SESSION_TYPES.filter((s) => s.id !== "online");

export const PHYSIO_SPECIALIZATIONS = [
  "Sports Therapy & Sports Massage", "Post-Surgery Rehabilitation", "Pain Management",
  "Respiratory Physiotherapy", "Neuro Rehabilitation",
  "Orthopedic", "Neurological", "Sports Rehab", "Post-Surgery",
  "Cardiopulmonary", "Pediatric", "Geriatric", "Women's Health",
];

// Same order as physioPage.categories; ids match the backend category filter.
export const PHYSIO_CATEGORIES = ["sports", "post_surgery", "pain_management", "respiratory", "neuro"];

export const PAYMENT_LABELS = {
  pending: "Payment pending",
  pending_verification: "Verifying payment",
  paid: "Paid",
  refund_pending: "Refund pending",
  refunded: "Refunded",
};

export function sessionLabel(type) {
  return SESSION_TYPES.find((s) => s.id === type)?.label || type;
}

export function publicPhysioModes(physio) {
  const mode = physio?.mode;
  if (mode === "clinic" || mode === "home_visit") return [mode];
  // "all", "online", or missing: physiotherapy is offered as clinic and home visit.
  return ["clinic", "home_visit"];
}

export function availableSessions(physio) {
  const modes = publicPhysioModes(physio);
  return PUBLIC_SESSION_TYPES.filter((s) => modes.includes(s.id));
}

export function sessionFee(physio, type) {
  const fee = Number(physio?.consultation_fee || 0);
  return type === "home_visit" ? Number(physio?.home_visit_fee || 0) || fee : fee;
}

export function qualificationBadges(qualification) {
  return String(qualification || "").split(/[,/|]/).map((q) => q.trim()).filter(Boolean);
}

export function rupees(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
}

export function formatSlot(booking) {
  const d = booking.preferred_date
    ? new Date(`${booking.preferred_date}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
    : "";
  return [d, booking.preferred_time && `${String(booking.preferred_time).slice(0, 5)} IST`].filter(Boolean).join(" · ");
}

// Mirrors app/utils/video_access.py: only an explicit zero fee is free.
export function isFreeSession(b) {
  const amount = b?.payment_amount;
  if (amount === null || amount === undefined || typeof amount === "boolean" || String(amount).trim() === "") return false;
  return Number(amount) === 0;
}

export function paymentLabel(b, t) {
  if (b.payment_status === "pending" && isFreeSession(b)) {
    return t ? t("physioPayment.free", "No payment needed") : "No payment needed";
  }
  return PAYMENT_LABELS[b.payment_status] || b.payment_status;
}

export function canJoinVideo(b) {
  if (b.session_type !== "online" || b.status !== "approved") return false;
  return b.payment_status === "paid" || (b.payment_status === "pending" && isFreeSession(b));
}

export async function physioRequest(path, { method = "GET", body, form } = {}) {
  const token = localStorage.getItem("wc4a_token");
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  let res;
  try {
    res = await fetch(`${PHYSIO_API}${path}`, {
      method, headers, cache: "no-store",
      body: form || (body !== undefined ? JSON.stringify(body) : undefined),
    });
  } catch {
    throw new Error("Could not reach the server. Please try again.");
  }
  const json = await res.json().catch(() => ({}));
  if (res.status === 401 && typeof window !== "undefined" && !window.location.pathname.includes("/login")) {
    localStorage.removeItem("wc4a_token");
    localStorage.removeItem("wc4a_user");
    const staff = window.location.pathname.startsWith("/admin") ? "admin" : "physiotherapist";
    const params = new URLSearchParams({
      staff,
      redirect: `${window.location.pathname}${window.location.search}`,
    });
    window.location.href = `/login?${params.toString()}`;
  }
  if (!res.ok) {
    const detail = Array.isArray(json.detail) ? json.detail.map((d) => d.msg).join(" ") : json.detail;
    throw new Error(detail || "Something went wrong. Please try again.");
  }
  return json;
}
