/**
 * DataConsent.jsx — DPDP Act, 2023 notice + consent (Nov 2026, admin request).
 *
 *  <DataNotice />   short itemised notice (what / who / your rights) shown
 *                   directly above a form's submit button.
 *
 * Nov 2026: the consent TICK-BOX was replaced by a pop-up that shows the
 * full Privacy Policy and makes the visitor scroll to the end and press
 * "I Agree & Continue" (see PolicyConsentModal.jsx). So this component is
 * now only the short notice; the line below tells the visitor what happens
 * when they press Submit. Marketing consent is never bundled in.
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
      <p style={{ margin: "8px 0 0", fontWeight: 600, color: "var(--wc-navy)" }}>
        When you press Submit, you will be shown the full Privacy Policy to read and accept before your request is sent.
      </p>
    </div>
  );
}
