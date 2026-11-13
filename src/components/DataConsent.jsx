/**
 * DataConsent.jsx — DPDP Act, 2023 notice + consent (Nov 2026, admin request).
 *
 *  <DataNotice />        itemised notice only (what / who / your rights)
 *  <DataConsent ... />   the notice PLUS an UN-TICKED checkbox, placed
 *                        directly above a form's submit button.
 *
 * Rules followed: the checkbox is never pre-ticked, it is one purpose only
 * (marketing is never bundled into it), and the notice is shown on the form
 * itself rather than behind a footer link.
 */
import { Link } from "react-router-dom";

const box = {
  background: "var(--wc-warm-white, #f8fafc)", border: "1px solid var(--wc-border, #e2e8f0)", borderRadius: 10,
  padding: "12px 14px", fontFamily: "'Inter',sans-serif", fontSize: 12.5, lineHeight: 1.65, color: "#475569", margin: "16px 0 0",
};
const h = { fontFamily: "'Manrope',sans-serif", fontSize: 13, fontWeight: 700, color: "var(--wc-navy)", margin: "0 0 6px" };

export function DataNotice({ health = true }) {
  return (
    <div style={box} role="note" aria-label="Notice of personal data collection">
      <p style={h}>🔒 Notice of personal data collection (DPDP Act, 2023)</p>
      <p style={{ margin: "0 0 4px" }}>
        <strong>What we collect and why:</strong> your name, contact number and address{health ? ", and any health details you type (age, conditions, mobility, care needs)" : ""}.
        We use them only to understand your request, arrange the right service and contact you.
      </p>
      <p style={{ margin: "0 0 4px" }}>
        <strong>Who sees it:</strong> our coordination team, and only the doctor, nurse, caregiver or hospital assigned to you, and only what they need. We never sell your data.
      </p>
      <p style={{ margin: 0 }}>
        <strong>Your rights:</strong> you can access, correct or erase your data, or withdraw consent, at any time through our{" "}
        <Link to="/data-request" style={{ color: "var(--wc-green)", fontWeight: 600 }}>Data Request page</Link> or our Grievance Officer. Full details in the{" "}
        <Link to="/privacy" style={{ color: "var(--wc-green)", fontWeight: 600 }}>Privacy Policy</Link>.
      </p>
    </div>
  );
}

export default function DataConsent({ checked, onChange, error, label, health = true }) {
  return (
    <div>
      <DataNotice health={health} />
      <label style={{ display: "flex", gap: 10, alignItems: "flex-start", fontFamily: "'Inter',sans-serif", fontSize: 13, color: "#374151", lineHeight: 1.6, cursor: "pointer", marginTop: 12 }}>
        <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} style={{ marginTop: 4, flexShrink: 0 }} />
        <span>{label || "I have read this notice and consent to We Care 4 'all' processing the information I enter here to arrange the service I have requested. *"}</span>
      </label>
      {error && <p style={{ color: "#ef4444", fontSize: 11.5, margin: "4px 0 0" }}>⚠ {error}</p>}
    </div>
  );
}
