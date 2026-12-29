import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../context/AuthContext";
import { canJoinVideo, formatSlot, paymentLabel, physioRequest, rupees, sessionLabel } from "../../utils/physiotherapy";

const card = { background: "#fff", border: "1px solid var(--wc-border)", borderRadius: 14, padding: 18, marginBottom: 14 };

export default function PhysiotherapistDashboard() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const [sessions, setSessions] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const json = await physioRequest("/my-sessions");
      setSessions(json.sessions || []);
      setError("");
    } catch (err) {
      setError(err.message);
      setSessions([]);
    }
  }, []);

  useEffect(() => {
    document.title = "Physiotherapist Dashboard — We Care 4 'all'";
    load();
  }, [load]);

  return (
    <div style={{ minHeight: "100vh", background: "#f0f6fc", fontFamily: "'Inter',sans-serif" }}>
      <div style={{ background: "linear-gradient(135deg,var(--wc-navy),var(--wc-navy-mid))", padding: "20px 16px 24px" }}>
        <div style={{ maxWidth: 860, margin: "0 auto", display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <div>
            <p style={{ margin: "0 0 4px", fontSize: 12, color: "rgba(255,255,255,.6)" }}>Physiotherapist</p>
            <h1 style={{ margin: 0, color: "#fff", fontSize: 24 }}>{user?.name || "Dashboard"}</h1>
          </div>
          <button type="button" onClick={logout} style={{ padding: "8px 14px", borderRadius: 8, border: "1px solid rgba(255,255,255,.3)", background: "transparent", color: "#fff", fontWeight: 700, cursor: "pointer" }}>
            Log out
          </button>
        </div>
      </div>
      <div style={{ maxWidth: 860, margin: "0 auto", padding: "24px 16px 60px" }}>
        <h2 style={{ fontSize: 19, color: "var(--wc-navy)", margin: "0 0 12px" }}>My Patient Sessions</h2>
        {error && <p role="alert" style={{ color: "#dc2626" }}>{error}</p>}
        {sessions === null && <p>Loading…</p>}
        {sessions?.length === 0 && !error && <p style={{ color: "var(--wc-muted)" }}>No sessions assigned yet.</p>}
        {sessions?.map((b) => (
          <div key={b.id} style={card}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
              <strong style={{ color: "var(--wc-navy)" }}>{b.patient?.full_name || "Patient"}</strong>
              <span style={{ fontSize: 12, fontWeight: 700, textTransform: "capitalize", color: "var(--wc-teal)" }}>{b.status}</span>
            </div>
            <p style={{ margin: "6px 0", fontSize: 13, color: "var(--wc-muted)" }}>
              {sessionLabel(b.session_type)} · {formatSlot(b)} · {rupees(b.payment_amount)} · {paymentLabel(b, t)}
            </p>
            {b.patient?.mobile && <p style={{ margin: "0 0 8px", fontSize: 13 }}>📞 {b.patient.mobile}</p>}
            {b.patient_address && <p style={{ margin: "0 0 8px", fontSize: 13, color: "var(--wc-muted)" }}>📍 {b.patient_address}</p>}
            {b.notes && <p style={{ margin: "0 0 8px", fontSize: 13, color: "#334155" }}>{b.notes}</p>}
            {canJoinVideo(b) && (
              <Link to={`/physiotherapy/video/${b.id}`} style={{ display: "inline-block", padding: "8px 14px", borderRadius: 8, background: "var(--wc-green)", color: "#fff", fontWeight: 700, fontSize: 13, textDecoration: "none" }}>
                🎥 Join session
              </Link>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
