/** Join-screen notice required before an online consultation. */
export default function TelemedicineNotice({ onConsentChange, consented }) {
  return (
    <div style={{
      background: "rgba(239,68,68,.12)",
      border: "1px solid rgba(248,113,113,.35)",
      borderRadius: "12px",
      padding: "14px 16px",
      marginBottom: "18px",
      textAlign: "left",
    }}>
      <p style={{
        fontFamily: "'Inter',sans-serif", fontSize: "13px", fontWeight: 700,
        color: "#fecaca", margin: "0 0 8px",
      }}>
        Telemedicine consent and emergency notice
      </p>
      <p style={{
        fontFamily: "'Inter',sans-serif", fontSize: "13px",
        color: "rgba(255,255,255,.82)", margin: "0 0 10px", lineHeight: 1.6,
      }}>
        Online consultations are not for medical emergencies — call 108 immediately.
      </p>
      <label style={{
        display: "flex", gap: "8px", alignItems: "flex-start",
        fontFamily: "'Inter',sans-serif", fontSize: "12.5px",
        color: "rgba(255,255,255,.78)", cursor: "pointer",
      }}>
        <input
          type="checkbox"
          checked={consented}
          onChange={(e) => onConsentChange(e.target.checked)}
          style={{ marginTop: "3px" }}
        />
        <span>
          I consent to this telemedicine consultation. I understand the doctor may
          not examine me in person, and I will seek emergency care if my condition is urgent.
        </span>
      </label>
    </div>
  );
}
