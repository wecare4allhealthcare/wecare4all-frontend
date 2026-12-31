/**
 * Recover a forgotten Patient ID by emailing it to the address on the account.
 * Staff logins already use email, so this is only for Patient ID logins.
 */
import { useState } from "react";
import { authAPI } from "../services/api";

const fieldStyle = {
  width: "100%",
  border: "1.5px solid #d1dce8",
  borderRadius: "10px",
  padding: "12px 16px",
  fontFamily: "'Inter',sans-serif",
  fontSize: "14px",
  color: "#1e293b",
  background: "var(--wc-warm-white)",
  outline: "none",
};

const labelStyle = {
  display: "block",
  fontFamily: "'Inter',sans-serif",
  fontSize: "12px",
  fontWeight: "600",
  color: "#374151",
  marginBottom: "5px",
};

const primaryBtn = {
  background: "linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",
  color: "#fff",
  fontFamily: "'Inter',sans-serif",
  fontWeight: "700",
  fontSize: "14px",
  padding: "13px",
  borderRadius: "10px",
  border: "none",
  cursor: "pointer",
};

export default function ForgotId({ onBack }) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [sent, setSent] = useState(false);

  const submit = async (e) => {
    e?.preventDefault();
    setErr("");
    if (!/\S+@\S+\.\S+/.test(email.trim())) {
      setErr("Enter the email you registered with.");
      return;
    }
    setLoading(true);
    try {
      await authAPI.forgotId(email.trim().toLowerCase());
      setSent(true);
    } catch (ex) {
      setErr(ex.response?.data?.detail || "Couldn't send your Patient ID. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div style={{ textAlign: "center", padding: "8px 0" }}>
        <div style={{
          background: "var(--wc-sage)", border: "1px solid #86efac",
          borderRadius: "10px", padding: "13px", marginBottom: "16px",
        }}>
          <p style={{ fontFamily: "'Inter',sans-serif", fontSize: "13px", color: "#15803d", fontWeight: "600", margin: 0 }}>
            If an account exists, we've sent the Patient ID to that email.
          </p>
        </div>
        <p style={{ fontFamily: "'Inter',sans-serif", fontSize: "13px", color: "#374151", marginBottom: "16px" }}>
          Check your inbox, then log in with that Patient ID and your password.
        </p>
        <button type="button" onClick={onBack} style={{ ...primaryBtn, width: "100%" }}>
          Back to Login
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      <p style={{ fontFamily: "'Inter',sans-serif", fontSize: "13px", color: "#374151", margin: 0 }}>
        Enter the email you registered with. We'll send your Patient ID to that inbox.
      </p>
      <div>
        <label style={labelStyle} htmlFor="forgot-id-email">Email Address</label>
        <input id="forgot-id-email" type="email" value={email}
          onChange={(e) => setEmail(e.target.value)} placeholder="your@email.com"
          style={fieldStyle} autoFocus />
      </div>
      {err && <p style={{ fontFamily: "'Inter',sans-serif", color: "#ef4444", fontSize: "12px", margin: 0 }}>⚠ {err}</p>}
      <button type="submit" disabled={loading} style={{ ...primaryBtn, opacity: loading ? 0.7 : 1 }}>
        {loading ? "Sending…" : "Send Patient ID"}
      </button>
      <button type="button" onClick={onBack}
        style={{ background: "none", border: "none", color: "var(--wc-muted)", fontSize: "13px", cursor: "pointer" }}>
        ← Back to login
      </button>
    </form>
  );
}
