import { useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";
import { useModalA11y } from "../hooks/useModalA11y";
import { trackAppointmentBook } from "../utils/analytics";
import { availableSessions, formatSlot, physioRequest, rupees, sessionFee, sessionLabel } from "../utils/physiotherapy";
import PhysioBadge from "./PhysioBadge";
import PhysiotherapyPayment from "./PhysiotherapyPayment";

const CSS = `
.pt-bg{position:fixed;inset:0;background:rgba(6,16,31,.6);z-index:2000;display:flex;align-items:flex-end;justify-content:center;font-family:'Inter',sans-serif;}
.pt-bg *{box-sizing:border-box;}
.pt-box{background:#fff;width:100%;max-width:520px;max-height:94vh;overflow-y:auto;border-radius:20px 20px 0 0;}
.pt-lbl{display:block;font-size:12px;font-weight:700;color:#374151;margin:0 0 5px;}
.pt-inp{width:100%;border:1.5px solid var(--wc-border);border-radius:9px;padding:10px 12px;font-family:'Inter',sans-serif;font-size:14px;background:var(--wc-warm-white);color:#1e293b;}
.pt-inp:focus{outline:none;border-color:var(--wc-green);background:#fff;}
.pt-btn{width:100%;padding:13px;border:none;border-radius:10px;background:linear-gradient(135deg,var(--wc-green),var(--wc-green-dark));color:#fff;font-family:'Inter',sans-serif;font-weight:700;font-size:14px;cursor:pointer;display:block;text-align:center;text-decoration:none;}
.pt-btn:disabled{opacity:.6;cursor:not-allowed;}
@media(min-width:640px){.pt-bg{align-items:center;padding:16px;}.pt-box{border-radius:18px;}}
`;

function todayISO() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export default function PhysiotherapyBookingModal({ physio, onClose }) {
  const { t } = useTranslation();
  const { isLoggedIn, isPatient } = useAuth();
  const location = useLocation();
  const boxRef = useRef(null);
  useModalA11y(boxRef, onClose);
  const sessions = availableSessions(physio);
  const [form, setForm] = useState({
    session_type: sessions[0]?.id || "clinic",
    preferred_date: "", preferred_time: "", patient_address: "", notes: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [booking, setBooking] = useState(null);
  const [paidState, setPaidState] = useState(null);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const fee = sessionFee(physio, form.session_type);

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setError("");
    if (!form.preferred_date || !form.preferred_time) return setError("Please choose a date and time.");
    if (form.session_type === "home_visit" && !form.patient_address.trim()) return setError("Please enter your address for the home visit.");
    setSaving(true);
    try {
      const json = await physioRequest("/book", { method: "POST", body: { physiotherapist_id: physio.id, ...form } });
      trackAppointmentBook("physiotherapists");
      setBooking(json.booking);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pt-bg" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <style>{CSS}</style>
      <div className="pt-box" ref={boxRef} role="dialog" aria-modal="true" aria-label="Book physiotherapy session">
        <div style={{ background: "linear-gradient(135deg,var(--wc-navy),var(--wc-navy-mid))", padding: "16px 20px",
          display: "flex", justifyContent: "space-between", gap: 12, position: "sticky", top: 0, zIndex: 1 }}>
          <div>
            <h3 style={{ color: "#fff", fontSize: 17, margin: "0 0 4px" }}>Book a Visit</h3>
            <p style={{ color: "rgba(255,255,255,.8)", fontSize: 13, margin: "0 0 8px" }}>{physio.full_name}</p>
            <PhysioBadge qualification={physio.qualification} onDark />
          </div>
          <button type="button" onClick={onClose} aria-label="Close" style={{ background: "rgba(255,255,255,.15)", border: "none",
            color: "#fff", width: 32, height: 32, borderRadius: 8, cursor: "pointer", fontSize: 18, flexShrink: 0 }}>×</button>
        </div>

        <div style={{ padding: 20 }}>
          {!isLoggedIn ? (
            <div style={{ textAlign: "center" }}>
              <p style={{ fontSize: 14, color: "var(--wc-muted)", marginBottom: 16 }}>Please log in to book and pay for a physiotherapy session.</p>
              <Link className="pt-btn" to={`/login?redirect=${encodeURIComponent(location.pathname)}`}>Log in to continue</Link>
            </div>
          ) : !isPatient ? (
            <p style={{ fontSize: 14, color: "var(--wc-muted)" }}>Physiotherapy sessions can be booked from a patient account.</p>
          ) : booking ? (
            <div>
              <p style={{ fontWeight: 700, color: "var(--wc-navy)", margin: "0 0 6px" }}>Booking request created</p>
              <p style={{ fontSize: 13, color: "var(--wc-muted)", margin: "0 0 16px" }}>
                {sessionLabel(booking.session_type)} · {formatSlot(booking)} · {rupees(booking.payment_amount)}
              </p>
              {paidState ? (
                <p style={{ background: "var(--wc-sage)", border: "1px solid #86efac", borderRadius: 10, padding: 12, fontSize: 13, color: "#15803d" }}>
                  {paidState === "paid" ? "✅ Payment received." : "⏳ Payment submitted and awaiting verification."} We'll confirm your session shortly.
                </p>
              ) : Number(booking.payment_amount) > 0 ? (
                <PhysiotherapyPayment booking={booking} onDone={setPaidState} />
              ) : (
                <p style={{ fontSize: 13 }}>
                  {booking.session_type === "online"
                    ? t("physioPayment.freeOnline", "This session is free. We'll confirm it shortly, and then you can join the video call from your physiotherapy bookings.")
                    : "We'll confirm your session shortly."}
                </p>
              )}
              <Link to="/patient/physiotherapy" style={{ display: "block", textAlign: "center", marginTop: 14, fontSize: 13, fontWeight: 700, color: "var(--wc-teal)" }}>
                View my physiotherapy bookings
              </Link>
            </div>
          ) : (
            <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
              <div>
                <span className="pt-lbl">Visit Type</span>
                {sessions.length === 0 ? (
                  <p style={{ fontSize: 13, color: "var(--wc-muted)", margin: 0 }}>This physiotherapist currently offers clinic and home visits. Please contact our care team if you need help booking.</p>
                ) : (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {sessions.map((s) => {
                    const active = form.session_type === s.id;
                    return (
                      <button key={s.id} type="button" aria-pressed={active}
                        onClick={() => setForm((f) => ({ ...f, session_type: s.id }))}
                        style={{ padding: "8px 14px", borderRadius: 8, cursor: "pointer", fontFamily: "inherit", fontSize: 13, fontWeight: 600,
                          border: `1.5px solid ${active ? "var(--wc-green)" : "var(--wc-border)"}`,
                          background: active ? "var(--wc-sage)" : "var(--wc-warm-white)",
                          color: active ? "var(--wc-green)" : "var(--wc-muted)" }}>
                        {s.icon} {s.label}
                      </button>
                    );
                  })}
                </div>
                )}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <label className="pt-lbl" htmlFor="pt-date">Preferred Date *</label>
                  <input id="pt-date" className="pt-inp" type="date" min={todayISO()} value={form.preferred_date} onChange={set("preferred_date")} />
                </div>
                <div>
                  <label className="pt-lbl" htmlFor="pt-time">Preferred Time *</label>
                  <input id="pt-time" className="pt-inp" type="time" value={form.preferred_time} onChange={set("preferred_time")} />
                </div>
              </div>
              {form.session_type === "home_visit" && (
                <div>
                  <label className="pt-lbl" htmlFor="pt-address">Home Visit Address *</label>
                  <textarea id="pt-address" className="pt-inp" rows={2} maxLength={500} value={form.patient_address}
                    onChange={set("patient_address")} placeholder="Flat/House No., Street, Area, City, Pincode" />
                </div>
              )}
              <div>
                <label className="pt-lbl" htmlFor="pt-notes">Notes</label>
                <textarea id="pt-notes" className="pt-inp" rows={3} maxLength={2000} value={form.notes}
                  onChange={set("notes")} placeholder="Describe your pain, injury, or recovery goal…" />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, color: "var(--wc-navy)" }}>
                <span>Session fee</span><span style={{ color: "var(--wc-green)" }}>{rupees(fee)}</span>
              </div>
              {error && <p role="alert" style={{ color: "#dc2626", fontSize: 13, margin: 0 }}>⚠ {error}</p>}
              <button className="pt-btn" type="submit" disabled={saving}>{saving ? "Booking…" : "Continue to Payment →"}</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
