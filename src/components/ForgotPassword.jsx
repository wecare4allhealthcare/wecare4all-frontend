/**
 * Shared OTP password-reset flow for staff, company, and employee logins.
 * Patient ID login still uses the existing email/SMS OTP tabs on /login.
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

export default function ForgotPassword({
  role,
  identifier = "email",
  initialEmail = "",
  initialPatientId = "",
  onBack,
}) {
  const [step, setStep] = useState("identify");
  const [email, setEmail] = useState(initialEmail);
  const [patientId, setPatientId] = useState(initialPatientId);
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const payload = () => (
    identifier === "patient_id"
      ? { role, patient_id: patientId.trim().toUpperCase() }
      : { role, email: email.trim().toLowerCase() }
  );

  const sendOtp = async (e) => {
    e?.preventDefault();
    setErr("");
    if (identifier === "patient_id") {
      if (!patientId.trim()) { setErr("Enter your Patient ID."); return; }
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      setErr("Enter a valid email.");
      return;
    }
    setLoading(true);
    try {
      await authAPI.staffForgotSend(payload());
      setStep("otp");
      setOtp("");
    } catch (ex) {
      setErr(ex.response?.data?.detail || "Couldn't send OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (e) => {
    e?.preventDefault();
    setErr("");
    if (!/^\d{6}$/.test(otp.trim())) { setErr("Enter the 6-digit OTP."); return; }
    setLoading(true);
    try {
      const r = await authAPI.staffForgotVerify({ ...payload(), otp: otp.trim() });
      setResetToken(r.data.reset_token);
      setStep("reset");
    } catch (ex) {
      setErr(ex.response?.data?.detail || "Incorrect OTP. Please try again.");
      setOtp("");
    } finally {
      setLoading(false);
    }
  };

  const savePassword = async (e) => {
    e?.preventDefault();
    setErr("");
    if (password.length < 8) { setErr("Password must be at least 8 characters."); return; }
    if (password !== confirm) { setErr("Passwords don't match."); return; }
    setLoading(true);
    try {
      await authAPI.resetPassword(password, resetToken);
      setStep("done");
    } catch (ex) {
      setErr(ex.response?.data?.detail || "Couldn't reset password.");
    } finally {
      setLoading(false);
    }
  };

  if (step === "done") {
    return (
      <div style={{ textAlign: "center", padding: "8px 0" }}>
        <p style={{ fontFamily: "'Inter',sans-serif", fontSize: "14px", color: "#374151", marginBottom: "16px" }}>
          Password updated. You can now log in with your new password.
        </p>
        <button type="button" onClick={onBack} style={{ ...primaryBtn, width: "100%" }}>
          Back to Login
        </button>
      </div>
    );
  }

  if (step === "reset") {
    return (
      <form onSubmit={savePassword} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        <p style={{ fontFamily: "'Inter',sans-serif", fontSize: "13px", color: "#374151", margin: 0 }}>
          OTP verified. Choose a new password.
        </p>
        <div>
          <label style={labelStyle} htmlFor={`forgot-${role}-new-password`}>New password</label>
          <input id={`forgot-${role}-new-password`} type="password" value={password}
            onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" style={fieldStyle} />
        </div>
        <div>
          <label style={labelStyle} htmlFor={`forgot-${role}-confirm-password`}>Confirm password</label>
          <input id={`forgot-${role}-confirm-password`} type="password" value={confirm}
            onChange={(e) => setConfirm(e.target.value)} placeholder="Re-enter password" style={fieldStyle} />
        </div>
        {err && <p style={{ fontFamily: "'Inter',sans-serif", color: "#ef4444", fontSize: "12px", margin: 0 }}>⚠ {err}</p>}
        <button type="submit" disabled={loading} style={{ ...primaryBtn, opacity: loading ? 0.7 : 1 }}>
          {loading ? "Saving…" : "Set New Password"}
        </button>
        <button type="button" onClick={onBack}
          style={{ background: "none", border: "none", color: "var(--wc-muted)", fontSize: "13px", cursor: "pointer" }}>
          ← Back to login
        </button>
      </form>
    );
  }

  if (step === "otp") {
    return (
      <form onSubmit={verifyOtp} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        <div style={{ background: "var(--wc-sage)", border: "1px solid #86efac", borderRadius: "10px", padding: "13px", textAlign: "center" }}>
          <p style={{ fontFamily: "'Inter',sans-serif", fontSize: "13px", color: "#15803d", fontWeight: "600", margin: 0 }}>
            If an account exists, an OTP has been sent.
          </p>
        </div>
        <div>
          <label style={labelStyle} htmlFor={`forgot-${role}-otp`}>Enter 6-digit OTP</label>
          <input id={`forgot-${role}-otp`} type="text" inputMode="numeric" maxLength={6} value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="000000" autoFocus
            style={{ ...fieldStyle, textAlign: "center", letterSpacing: "6px", fontWeight: 700, fontSize: "20px" }} />
        </div>
        {err && <p style={{ fontFamily: "'Inter',sans-serif", color: "#ef4444", fontSize: "12px", margin: 0, textAlign: "center" }}>⚠ {err}</p>}
        <button type="submit" disabled={loading || otp.length < 6} style={{ ...primaryBtn, opacity: loading || otp.length < 6 ? 0.65 : 1 }}>
          {loading ? "Verifying…" : "Verify OTP"}
        </button>
        <button type="button" onClick={() => { setStep("identify"); setOtp(""); setErr(""); }}
          style={{ background: "none", border: "none", color: "var(--wc-muted)", fontSize: "13px", cursor: "pointer" }}>
          ← Change details
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={sendOtp} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      <p style={{ fontFamily: "'Inter',sans-serif", fontSize: "13px", color: "#374151", margin: 0 }}>
        Reset your password with a one-time OTP.
      </p>
      {identifier === "patient_id" ? (
        <div>
          <label style={labelStyle} htmlFor={`forgot-${role}-patient-id`}>Patient ID</label>
          <input id={`forgot-${role}-patient-id`} type="text" value={patientId}
            onChange={(e) => setPatientId(e.target.value)} placeholder="e.g. WC-26-000123"
            style={{ ...fieldStyle, textTransform: "uppercase" }} autoFocus />
        </div>
      ) : (
        <div>
          <label style={labelStyle} htmlFor={`forgot-${role}-email`}>Email Address</label>
          <input id={`forgot-${role}-email`} type="email" value={email}
            onChange={(e) => setEmail(e.target.value)} placeholder="your@email.com"
            style={fieldStyle} autoFocus />
        </div>
      )}
      {err && <p style={{ fontFamily: "'Inter',sans-serif", color: "#ef4444", fontSize: "12px", margin: 0 }}>⚠ {err}</p>}
      <button type="submit" disabled={loading} style={{ ...primaryBtn, opacity: loading ? 0.7 : 1 }}>
        {loading ? "Sending OTP…" : "Send OTP"}
      </button>
      <button type="button" onClick={onBack}
        style={{ background: "none", border: "none", color: "var(--wc-muted)", fontSize: "13px", cursor: "pointer" }}>
        ← Back to login
      </button>
    </form>
  );
}
