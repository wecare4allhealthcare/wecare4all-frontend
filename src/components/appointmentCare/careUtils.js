export const MAX_RESCHEDULES = 2; // keep in sync with app/routes/appointment_care.py
export const MAX_RESCHEDULE_DAYS_AHEAD = 90;

export function apiError(err, fallback) {
  const detail = err?.response?.data?.detail;
  return typeof detail === "string" && detail ? detail : fallback;
}

// Appointment times are IST wall-clock regardless of the viewer's timezone.
export function istDate(offsetDays = 0) {
  const ms = Date.now() + 330 * 60000 + offsetDays * 86400000;
  return new Date(ms).toISOString().slice(0, 10);
}

export function addDays(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function formatDate(dateStr, opts = { day: "numeric", month: "short", year: "numeric" }) {
  if (!dateStr) return "";
  return new Date(`${String(dateStr).slice(0, 10)}T00:00:00Z`)
    .toLocaleDateString("en-IN", { ...opts, timeZone: "UTC" });
}

export function formatTime(value) {
  if (!value) return "";
  const [h, m] = value.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

export function isFutureSlot(appt) {
  if (!appt.appointment_date || !appt.appointment_time) return false;
  return new Date(`${appt.appointment_date}T${appt.appointment_time.slice(0, 5)}:00+05:30`) > new Date();
}

export const bookingLink = (appt) => (appt.doctor_id && appt.doctors ? `/doctors/${appt.doctor_id}` : "/doctors");

const font = "'Inter',sans-serif";
const btn = {
  padding: "11px 16px", borderRadius: "9px", fontFamily: font, fontWeight: 700,
  fontSize: "14px", cursor: "pointer", border: "none",
};

export const ui = {
  text: { fontFamily: font, fontSize: "13px", color: "var(--wc-muted)", lineHeight: 1.6, margin: "0 0 12px" },
  label: { display: "block", fontFamily: font, fontSize: "12.5px", fontWeight: 700, color: "#374151", margin: "0 0 6px" },
  input: {
    width: "100%", boxSizing: "border-box", border: "1.5px solid var(--wc-border)", borderRadius: "10px",
    padding: "11px 12px", fontFamily: font, fontSize: "14px", color: "#1e293b", background: "#fff",
  },
  primary: { ...btn, background: "linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))", color: "#fff" },
  secondary: { ...btn, background: "#f1f5f9", color: "#374151", fontWeight: 600 },
  danger: { ...btn, background: "#fff", border: "1.5px solid #fecaca", color: "#b91c1c", fontWeight: 600 },
  error: { fontFamily: font, color: "#b91c1c", fontSize: "13px", margin: "10px 0 0" },
  notice: {
    background: "#fffbeb", border: "1px solid #fde68a", color: "#92400e", borderRadius: "10px",
    padding: "10px 12px", fontFamily: font, fontSize: "12.5px", lineHeight: 1.55, margin: "0 0 14px",
  },
  actions: { display: "flex", gap: "10px", flexWrap: "wrap", justifyContent: "flex-end", marginTop: "18px" },
};

export const busy = (style, disabled) => (disabled ? { ...style, opacity: 0.6, cursor: "not-allowed" } : style);
