import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PhysiotherapyPayment from "../../components/PhysiotherapyPayment";
import { showToast } from "../../components/Toast";
import { canJoinVideo, formatSlot, paymentLabel, physioRequest, rupees, sessionLabel } from "../../utils/physiotherapy";

const card = { background: "#fff", border: "1px solid var(--wc-border)", borderRadius: 14, padding: 18, marginBottom: 14 };
const btn = { padding: "8px 14px", borderRadius: 8, border: "1.5px solid var(--wc-border)", background: "#fff",
  fontFamily: "inherit", fontSize: 13, fontWeight: 700, cursor: "pointer", color: "var(--wc-navy)", textDecoration: "none" };
const primary = { ...btn, background: "var(--wc-green)", borderColor: "var(--wc-green)", color: "#fff" };

function Summary({ b, title }) {
  const { t } = useTranslation();
  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
        <strong style={{ color: "var(--wc-navy)" }}>{title}</strong>
        <span style={{ fontSize: 12, fontWeight: 700, textTransform: "capitalize", color: "var(--wc-teal)" }}>{b.status}</span>
      </div>
      <p style={{ margin: "6px 0", fontSize: 13, color: "var(--wc-muted)" }}>
        {sessionLabel(b.session_type)} · {formatSlot(b)} · {rupees(b.payment_amount)} · {paymentLabel(b, t)}
      </p>
      {b.patient_address && <p style={{ margin: "0 0 6px", fontSize: 13, color: "var(--wc-muted)" }}>📍 {b.patient_address}</p>}
      {b.notes && <p style={{ margin: "0 0 6px", fontSize: 13, color: "#334155" }}>{b.notes}</p>}
    </>
  );
}

export default function PhysiotherapyBookings() {
  const [bookings, setBookings] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [error, setError] = useState("");
  const [payingId, setPayingId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    try {
      const [mine, assigned] = await Promise.all([physioRequest("/my-bookings"), physioRequest("/my-sessions")]);
      setBookings(mine.bookings || []);
      setSessions(assigned.sessions || []);
      setError("");
    } catch (err) {
      setError(err.message);
      setBookings((prev) => prev || []);
    }
  }, []);

  useEffect(() => {
    document.title = "Physiotherapy Bookings — We Care 4 'all'";
    load();
  }, [load]);

  const cancel = async (b) => {
    if (!window.confirm("Cancel this physiotherapy booking?")) return;
    setBusyId(b.id);
    try {
      await physioRequest(`/${b.id}/cancel`, { method: "PUT" });
      showToast("Booking cancelled", "success");
      await load();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f0f6fc", fontFamily: "'Inter',sans-serif", padding: "28px 16px 60px" }}>
      <div style={{ maxWidth: 820, margin: "0 auto" }}>
        <Link to="/patient/dashboard" style={{ fontSize: 13, color: "var(--wc-teal)", fontWeight: 700 }}>← Dashboard</Link>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, margin: "12px 0 18px" }}>
          <h1 style={{ fontSize: 24, color: "var(--wc-navy)", margin: 0 }}>Physiotherapy Bookings</h1>
          <Link to="/physiotherapists" style={primary}>Book a session</Link>
        </div>

        {error && <p role="alert" style={{ color: "#dc2626" }}>{error}</p>}
        {bookings === null && <p>Loading…</p>}
        {bookings?.length === 0 && !error && <p style={{ color: "var(--wc-muted)" }}>You haven't booked any physiotherapy sessions yet.</p>}

        {bookings?.map((b) => {
          const active = ["pending", "approved"].includes(b.status);
          const payable = active && b.payment_status === "pending" && Number(b.payment_amount) > 0;
          return (
            <div key={b.id} style={card}>
              <Summary b={b} title={b.physiotherapist?.full_name || "Physiotherapist"} />
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
                {payable && <button style={primary} onClick={() => setPayingId(payingId === b.id ? null : b.id)}>Pay {rupees(b.payment_amount)}</button>}
                {canJoinVideo(b) && <Link style={primary} to={`/physiotherapy/video/${b.id}`}>🎥 Join session</Link>}
                {active && b.payment_status !== "pending_verification" && (
                  <button style={{ ...btn, opacity: busyId === b.id ? 0.6 : 1 }} disabled={busyId === b.id} onClick={() => cancel(b)}>Cancel</button>
                )}
              </div>
              {payable && payingId === b.id && (
                <div style={{ marginTop: 14 }}>
                  <PhysiotherapyPayment booking={b} onDone={() => { setPayingId(null); load(); }} />
                </div>
              )}
            </div>
          );
        })}

        {sessions.length > 0 && (
          <>
            <h2 style={{ fontSize: 19, color: "var(--wc-navy)", margin: "28px 0 12px" }}>My Patient Sessions</h2>
            {sessions.map((b) => (
              <div key={b.id} style={card}>
                <Summary b={b} title={b.patient?.full_name || "Patient"} />
                {b.patient?.mobile && <p style={{ margin: "0 0 8px", fontSize: 13 }}>📞 {b.patient.mobile}</p>}
                {canJoinVideo(b) && <Link style={{ ...primary, display: "inline-block" }} to={`/physiotherapy/video/${b.id}`}>🎥 Join session</Link>}
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
