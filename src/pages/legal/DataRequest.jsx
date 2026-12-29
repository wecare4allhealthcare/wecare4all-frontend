/**
 * DataRequest.jsx — /data-request (Nov 2026, DPDP Act, 2023 admin request)
 *
 * A clear, public path for the statutory rights: access, correction,
 * erasure and withdrawal of consent. Submits to the existing
 * POST /auth/contact endpoint (subject "DPDP Data Request - <type>") so the
 * request lands in the admin's Contacts inbox — no backend / DB change.
 * Identity is verified by the team (call back on the registered number)
 * before anything is changed or deleted.
 *
 * NOTE: requests sent through this form are handled by the team. Patients
 * can also delete their own account from /patient/profile.
 */
import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import LegalLayout from "./LegalLayout";
import SEO from "../../components/SEO";
import { showToast } from "../../components/Toast";
import { PRIVACY_CONTACT as PC } from "../../config/privacyContact";

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";
const NO_EMAIL = "no-email-provided@wecare4all.in";
const TYPES = [
  ["Access", "Send me a summary of the data you hold about me"],
  ["Correction", "Correct inaccurate details (address, phone number, medical history)"],
  ["Erasure", "Delete my personal data permanently"],
  ["Withdraw consent", "I withdraw my consent for you to use my data"],
];

const inp = { width: "100%", border: "1.5px solid var(--wc-border)", borderRadius: 9, padding: "11px 14px", fontFamily: "'Inter',sans-serif", fontSize: 14, color: "#1e293b", background: "var(--wc-warm-white)", outline: "none", boxSizing: "border-box" };
const lbl = { display: "block", fontSize: 12.5, fontWeight: 600, color: "#374151", margin: "14px 0 5px" };
const er = (m) => (m ? <p style={{ color: "#ef4444", fontSize: 11.5, margin: "4px 0 0" }}>⚠ {m}</p> : null);

export default function DataRequest() {
  const { t: tr } = useTranslation();
  const [f, setF] = useState({ type: "", name: "", mobile: "", email: "", details: "", confirm: false });
  const [errs, setErrs] = useState({});
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const set = (k, v) => { setF((p) => ({ ...p, [k]: v })); if (errs[k]) setErrs((p) => ({ ...p, [k]: "" })); };

  const submit = async (e) => {
    e.preventDefault();
    const x = {};
    if (!f.type) x.type = "Choose what you would like us to do";
    if (!f.name.trim()) x.name = "Name required";
    if (!/^[+\d][\d\s-]{8,15}$/.test(f.mobile.trim())) x.mobile = "A valid number is required so we can verify you";
    if (f.email.trim() && !/\S+@\S+\.\S+/.test(f.email)) x.email = "Enter a valid email or leave blank";
    if (!f.confirm) x.confirm = "Please confirm this";
    if (Object.keys(x).length) { setErrs(x); return; }
    setLoading(true);
    try {
      const res = await fetch(`${API}/auth/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: f.name.trim(),
          email: f.email.trim() || NO_EMAIL,
          mobile: f.mobile.trim(),
          subject: `DPDP Data Request - ${f.type}`,
          message:
            `DPDP DATA REQUEST\nRequest type: ${f.type}\n` +
            `Applicant confirmed they are the person concerned or authorised to act for them: YES\n` +
            `Details: ${f.details.trim() || "-"}\n\nAction: verify identity by calling the number above, then process.`,
        }),
      });
      if (!res.ok) throw new Error("failed");
      setDone(true);
    } catch {
      showToast(`Could not send your request. Please email ${PC.email} or call ${PC.phone}`, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <SEO title="Data Request" path="/data-request" noindex
        description="Request access to, correction of, or deletion of your personal data, or withdraw your consent." />
      <LegalLayout title="Your Data Request" lastUpdated="7 November 2026">
        <p>
          Under India's Digital Personal Data Protection (DPDP) Act, 2023 you can ask us to give you a
          summary of your data, correct it, delete it, or withdraw your consent. Fill in the form below.
          Our team will verify your identity (usually by calling the number you give) before acting.
          Some records, such as financial and tax records, must be kept by law.
        </p>

        <p>
          <strong>{tr("deleteAccount.drLead", "Want to delete your patient account now?")}</strong>{" "}
          {tr("deleteAccount.drBody", "You can do it yourself from the Delete Account section at the bottom of your profile. Use the form below for anything else, or if you can't sign in.")}{" "}
          <Link to="/patient/profile">{tr("deleteAccount.drLink", "Go to My Profile")}</Link>
        </p>

        {done ? (
          <div style={{ background: "var(--wc-sage)", border: "1.5px solid #86efac", borderRadius: 14, padding: 24, textAlign: "center", marginTop: 20 }}>
            <p style={{ fontSize: 28, margin: "0 0 6px" }}>✅</p>
            <p style={{ fontWeight: 700, color: "var(--wc-navy)", margin: "0 0 6px" }}>Request received</p>
            <p style={{ margin: 0 }}>Our team will contact you on the number you gave to verify your identity and process your request.</p>
          </div>
        ) : (
          <form onSubmit={submit} noValidate style={{ background: "#fff", border: "1.5px solid var(--wc-border)", borderRadius: 14, padding: "6px 22px 22px", marginTop: 20 }}>
            <span style={lbl}>What would you like us to do? *</span>
            {TYPES.map(([t, d]) => (
              <label key={t} style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "9px 12px", marginBottom: 7, border: `1.5px solid ${f.type === t ? "var(--wc-green)" : "var(--wc-border)"}`, background: f.type === t ? "var(--wc-sage)" : "#fff", borderRadius: 10, cursor: "pointer", fontSize: 13.5, color: "#374151" }}>
                <input type="radio" name="type" checked={f.type === t} onChange={() => set("type", t)} style={{ marginTop: 4 }} />
                <span><strong style={{ fontWeight: 600 }}>{t}</strong> — {d}</span>
              </label>
            ))}
            {er(errs.type)}
            <label style={lbl} htmlFor="dr-name">Your name *</label>
            <input id="dr-name" style={inp} value={f.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" />
            {er(errs.name)}
            <label style={lbl} htmlFor="dr-mobile">Contact number you used with us *</label>
            <input id="dr-mobile" type="tel" style={inp} value={f.mobile} onChange={(e) => set("mobile", e.target.value)} autoComplete="tel" />
            {er(errs.mobile)}
            <label style={lbl} htmlFor="dr-email">Email you used with us (optional)</label>
            <input id="dr-email" type="email" style={inp} value={f.email} onChange={(e) => set("email", e.target.value)} autoComplete="email" />
            {er(errs.email)}
            <label style={lbl} htmlFor="dr-details">Anything we should know? (optional)</label>
            <textarea id="dr-details" rows={3} style={{ ...inp, resize: "vertical" }} value={f.details} onChange={(e) => set("details", e.target.value)}
              placeholder="e.g. which service or booking this is about" />
            <label style={{ display: "flex", gap: 10, alignItems: "flex-start", fontSize: 13, color: "#374151", lineHeight: 1.6, cursor: "pointer", marginTop: 16 }}>
              <input type="checkbox" checked={f.confirm} onChange={(e) => set("confirm", e.target.checked)} style={{ marginTop: 4 }} />
              <span>I am the person this data is about, or I am authorised to act for them. *</span>
            </label>
            {er(errs.confirm)}
            <button type="submit" disabled={loading} style={{ marginTop: 18, width: "100%", border: "none", borderRadius: 10, padding: 14, fontFamily: "'Inter',sans-serif", fontSize: 15, fontWeight: 700, color: "#fff", cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.7 : 1, background: "linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))" }}>
              {loading ? "Sending…" : "Send my request"}
            </button>
          </form>
        )}

        <h2>Nodal Officer (Grievance Redressal Officer)</h2>
        <ul>
          {PC.officerName && <li><strong>Name:</strong> {PC.officerName}</li>}
          <li><strong>Designation:</strong> {PC.designation}</li>
          <li><strong>Email:</strong> <a href={`mailto:${PC.email}`}>{PC.email}</a></li>
          <li><strong>Phone:</strong> <a href={PC.phoneHref}>{PC.phone}</a></li>
          <li><strong>Address:</strong> {PC.address}</li>
        </ul>
      </LegalLayout>
    </>
  );
}
