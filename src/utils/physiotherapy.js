import { fetchWithRetry } from "./fetchRetry";
import { logoutIfSessionInvalid } from "./sessionGuard";

export const PHYSIO_API = `${import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1"}/physiotherapy`;

// Historical bookings may still be "online"; public physiotherapy is in-person only.
export const SESSION_TYPES = [
  { id: "online", label: "Online", icon: "🎥" },
  { id: "clinic", label: "Clinic", icon: "🏥" },
  { id: "home_visit", label: "Home Visit", icon: "🏠" },
];

export const PUBLIC_SESSION_TYPES = SESSION_TYPES.filter((s) => s.id !== "online");

export const PHYSIO_PEDIATRIC_SUBAREAS = [
  "Speech Therapy",
  "Occupational Therapy",
  "Physical Therapy",
];

// Canonical tags shown on Admin / Physio multi-select and the public filter.
export const PHYSIO_THERAPY_AREAS = [
  "Neuro Therapy",
  "Rehabilitation",
  "Pain Management",
  "Pediatric Therapy",
  ...PHYSIO_PEDIATRIC_SUBAREAS,
  "Sports Therapy",
  "Sports Massage",
  "Pulmonary Therapy",
  "Cardiac Therapy",
  "Orthopedic",
  "Geriatric",
  "Women's Health",
  "Myofascial & Viscerofascial Release",
];

// Older stored labels stay selectable so existing profiles keep their tags.
export const PHYSIO_LEGACY_THERAPY_AREAS = [
  "Neuro Rehabilitation",
  "Post-Surgery Rehabilitation",
  "Respiratory Physiotherapy",
  "Cardiopulmonary",
  "Pediatric",
  "Sports Therapy & Sports Massage",
  "Neurological",
  "Sports Rehab",
  "Post-Surgery",
];

export const PHYSIO_SPECIALIZATIONS = [
  ...PHYSIO_THERAPY_AREAS,
  ...PHYSIO_LEGACY_THERAPY_AREAS,
];

export const PHYSIO_FILTER_OPTIONS = [
  { value: "Neuro Therapy", label: "Neuro Therapy (Neuro Rehabilitation)" },
  { value: "Rehabilitation", label: "Rehabilitation (Post-Surgery Rehabilitation)" },
  { value: "Pain Management", label: "Pain Management" },
  { value: "Pediatric Therapy", label: "Pediatric Therapy", group: "Pediatric Therapy" },
  { value: "Speech Therapy", label: "Speech Therapy", group: "Pediatric Therapy" },
  { value: "Occupational Therapy", label: "Occupational Therapy", group: "Pediatric Therapy" },
  { value: "Physical Therapy", label: "Physical Therapy", group: "Pediatric Therapy" },
  { value: "Sports Therapy", label: "Sports Therapy" },
  { value: "Sports Massage", label: "Sports Massage" },
  { value: "Pulmonary Therapy", label: "Pulmonary Therapy (Respiratory Physiotherapy)" },
  { value: "Cardiac Therapy", label: "Cardiac Therapy (Cardiopulmonary)" },
  { value: "Orthopedic", label: "Orthopedic" },
  { value: "Geriatric", label: "Geriatric" },
  { value: "Women's Health", label: "Women's Health" },
  { value: "Myofascial & Viscerofascial Release", label: "Myofascial & Viscerofascial Release" },
];

export function parseTherapyAreas(value) {
  const parts = Array.isArray(value) ? value : String(value || "").split(/[,|]/);
  const seen = new Set();
  const out = [];
  for (const part of parts) {
    const area = String(part || "").trim();
    const key = area.toLowerCase();
    if (!area || seen.has(key)) continue;
    seen.add(key);
    out.push(area);
  }
  return out;
}

export function joinTherapyAreas(areas) {
  return parseTherapyAreas(areas).join(", ");
}

export function modeFromChecks(clinic, homeVisit) {
  if (clinic && homeVisit) return "all";
  if (clinic) return "clinic";
  if (homeVisit) return "home_visit";
  return "";
}

export function checksFromMode(mode) {
  if (mode === "clinic") return { clinic: true, home_visit: false };
  if (mode === "home_visit") return { clinic: false, home_visit: true };
  if (!mode) return { clinic: false, home_visit: false };
  return { clinic: true, home_visit: true };
}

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

export function sessionFeeTo(physio, type) {
  const clinicTo = Number(physio?.consultation_fee_to || 0) || 0;
  if (type !== "home_visit") return clinicTo;
  const visitFrom = Number(physio?.home_visit_fee || 0);
  const visitTo = Number(physio?.home_visit_fee_to || 0) || 0;
  if (visitFrom > 0 || visitTo > 0) return visitTo;
  return clinicTo;
}

export function formatFeeRange(from, to) {
  const start = Number(from || 0);
  const end = Number(to || 0);
  if (end > start) return `${rupees(start)} – ${rupees(end)}`;
  return rupees(start);
}

export function sessionFeeLabel(physio, type) {
  return formatFeeRange(sessionFee(physio, type), sessionFeeTo(physio, type));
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
    res = await fetchWithRetry(`${PHYSIO_API}${path}`, {
      method, headers, cache: "no-store",
      body: form || (body !== undefined ? JSON.stringify(body) : undefined),
    });
  } catch {
    throw new Error("Could not reach the server. Please try again.");
  }
  const json = await res.json().catch(() => ({}));
  if (res.status === 401 && typeof window !== "undefined" && !window.location.pathname.includes("/login")) {
    await logoutIfSessionInvalid(() => {
      const staff = window.location.pathname.startsWith("/admin") ? "admin" : "physiotherapist";
      const params = new URLSearchParams({
        staff,
        redirect: `${window.location.pathname}${window.location.search}`,
      });
      window.location.href = `/login?${params.toString()}`;
    });
  }
  if (!res.ok) {
    const detail = Array.isArray(json.detail) ? json.detail.map((d) => d.msg).join(" ") : json.detail;
    throw new Error(detail || "Something went wrong. Please try again.");
  }
  return json;
}
