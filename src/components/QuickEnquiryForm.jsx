import { useState } from "react";
import { showToast } from "./Toast";
import { trackEnquirySubmit } from "../utils/analytics";

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";
const NO_EMAIL = "no-email-provided@wecare4all.in";

export default function QuickEnquiryForm({
  subject = "Healthcare Assistance Enquiry",
  heading = "Need help in under 2 minutes?",
  sub = "Share your name and mobile number. Our care team will call you back — no account needed.",
  cta = "Request a callback",
}) {
  const [form, setForm] = useState({ full_name: "", mobile: "", message: "" });
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.full_name.trim() || !form.mobile.trim()) {
      showToast("Please enter your name and mobile number.", "error");
      return;
    }
    if (loading) return;
    setLoading(true);
    try {
      const res = await fetch(`${API}/auth/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: form.full_name.trim(),
          email: NO_EMAIL,
          mobile: form.mobile.trim(),
          subject,
          message: form.message.trim() || `${subject} — callback requested.`,
        }),
      });
      const json = await res.json();
      const detail = Array.isArray(json.detail) ? (json.detail[0]?.msg || "Failed") : (json.detail || "Failed");
      if (!res.ok) throw new Error(detail);
      trackEnquirySubmit(subject);
      setDone(true);
    } catch (err) {
      showToast(err.message || "Couldn't send your enquiry. Please call us instead.", "error");
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div style={{ background: "#fff", border: "1px solid var(--wc-border)", borderRadius: 16, padding: 24, textAlign: "center" }}>
        <p style={{ fontFamily: "'Manrope',sans-serif", fontWeight: 700, color: "var(--wc-navy)", margin: 0 }}>Thank you. We will call you shortly.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} style={{ background: "#fff", border: "1px solid var(--wc-border)", borderRadius: 16, padding: 22 }}>
      <h3 style={{ fontFamily: "'Manrope',sans-serif", fontSize: 20, color: "var(--wc-navy)", margin: "0 0 6px" }}>{heading}</h3>
      <p style={{ fontFamily: "'Inter',sans-serif", fontSize: 13.5, color: "var(--wc-muted)", margin: "0 0 14px" }}>{sub}</p>
      <input value={form.full_name} onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
        placeholder="Your name" className="ad-inp"
        style={{ width: "100%", marginBottom: 10, border: "1.5px solid var(--wc-border)", borderRadius: 9, padding: "10px 12px" }} />
      <input value={form.mobile} onChange={(e) => setForm((p) => ({ ...p, mobile: e.target.value }))}
        placeholder="Mobile number" className="ad-inp"
        style={{ width: "100%", marginBottom: 10, border: "1.5px solid var(--wc-border)", borderRadius: 9, padding: "10px 12px" }} />
      <textarea value={form.message} onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
        placeholder="How can we help? (optional)" rows={3}
        style={{ width: "100%", marginBottom: 12, border: "1.5px solid var(--wc-border)", borderRadius: 9, padding: "10px 12px", fontFamily: "'Inter',sans-serif" }} />
      <button type="submit" disabled={loading}
        style={{ width: "100%", padding: "12px 16px", border: "none", borderRadius: 9, cursor: loading ? "not-allowed" : "pointer",
          background: "linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))", color: "#fff",
          fontFamily: "'Inter',sans-serif", fontWeight: 700, opacity: loading ? 0.6 : 1 }}>
        {loading ? "Submitting..." : cta}
      </button>
    </form>
  );
}
