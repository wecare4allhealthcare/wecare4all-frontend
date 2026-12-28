/**
 * patient/Dashboard.jsx — Phase C Update
 * ADDED:
 * 1. Mobile responsive (2-col stats on mobile)
 * 2. View prescription/doctor notes on completed appointments
 * 3. Re-book button on past appointments
 * 4. Payment history link
 * 5. Better quick actions
 */
import { useEffect, useState, useRef } from "react";
import { showToast } from "../../components/Toast";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useTranslation } from "react-i18next";
import NotificationBell from "../../components/NotificationBell";
import { useModalA11y } from "../../hooks/useModalA11y";
import { downloadICS, googleCalendarUrl } from "../../utils/calendarExport";
import { downloadPrescriptionPDF, downloadAppointmentHistoryPDF, downloadAppointmentSummaryPDF, downloadHealthSummaryPDF } from "../../utils/pdfExport";
import SetPasswordPopup, { consumePendingPasswordSetup } from "./SetPasswordPopup";
import WeightLossModal from "../../components/WeightLossModal";

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

const G = `
.pd{font-family:'Inter',sans-serif;color:#1e293b;background:#f0f6fc;min-height:100vh;}
.pd *{box-sizing:border-box;} .pd a{text-decoration:none;}
.pd h1,.pd h2,.pd h3{font-family:'Manrope',sans-serif;}
@keyframes spin{to{transform:rotate(360deg)}}
.spin{width:32px;height:32px;border:3px solid var(--wc-border);border-top:3px solid var(--wc-green);
  border-radius:50%;animation:spin .8s linear infinite;margin:0 auto;}
.appt-card{background:#fff;border:1px solid var(--wc-border);border-radius:14px;
  padding:16px;transition:all .25s;box-shadow:0 2px 8px rgba(18,59,74,.05);}
.appt-card:hover{box-shadow:0 8px 24px rgba(18,59,74,.10);}
/* Stats — 2 col mobile, 4 col desktop */
.stat-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin-bottom:22px;}
@media(min-width:600px){.stat-grid{grid-template-columns:repeat(4,1fr);}}
/* Quick actions — 3 col mobile, auto desktop */
.quick-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;}
@media(min-width:500px){.quick-grid{grid-template-columns:repeat(auto-fill,minmax(min(120px,100%),1fr));}}
.quick-btn{display:flex;flex-direction:column;align-items:center;gap:6px;
  padding:14px 10px;background:#fff;border:1.5px solid var(--wc-border);border-radius:12px;
  text-decoration:none;transition:all .22s;text-align:center;}
.quick-btn:hover{border-color:var(--wc-green);background:var(--wc-sage);transform:translateY(-2px);}
/* Tabs */
.tab-row{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px;
  -ms-overflow-style:none;scrollbar-width:none;}
.tab-row::-webkit-scrollbar{display:none;}
.tab-btn{padding:8px 18px;border-radius:9px;border:1.5px solid var(--wc-border);
  background:#fff;font-family:'Inter',sans-serif;font-size:13px;
  font-weight:600;cursor:pointer;transition:all .2s;color:var(--wc-muted);
  white-space:nowrap;flex-shrink:0;text-decoration:none;display:inline-block;}
.tab-btn.active{background:var(--wc-navy);border-color:var(--wc-navy);color:#fff;}
/* Action buttons */
.act-btn{padding:8px 14px;border-radius:8px;font-family:'Inter',sans-serif;
  font-size:12px;font-weight:600;cursor:pointer;transition:all .2s;
  text-decoration:none;display:inline-flex;align-items:center;gap:5px;border:none;}
`;

const STATUS_STYLES = {
  pending:   {bg:"#fef9c3",color:"#854d0e"},
  approved:  {bg:"#dcfce7",color:"#15803d"},
  rejected:  {bg:"#fee2e2",color:"#991b1b"},
  completed: {bg:"#dbeafe",color:"#1e40af"},
  cancelled: {bg:"#fee2e2",color:"#991b1b"},
};
// Labels come from t("patientDashboard.status.*") / t("patientDashboard.type.*")
// inside each component (translation needs the useTranslation hook, which
// can't be called at module scope) — see AppointmentCard/PrescriptionModal.

function ReviewModal({ appt, onClose, onSubmitted }) {
  const { t } = useTranslation();
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const boxRef = useRef(null);
  useModalA11y(boxRef, onClose);

  const submit = async () => {
    if (rating === 0) { setError(t("patientDashboard.review.selectRating")); return; }
    setSubmitting(true);
    setError("");
    try {
      const token = localStorage.getItem("wc4a_token");
      const res   = await fetch(`${API}/reviews`, {
        method:"POST",
        headers:{"Content-Type":"application/json", Authorization:`Bearer ${token}`},
        body: JSON.stringify({ appointment_id: appt.id, rating, review_text: text.trim() || null }),
      });
      const json = await res.json();
      if (!res.ok) { setError(json.detail || t("patientDashboard.review.submitFailed")); return; }
      onSubmitted();
    } catch { setError(t("patientDashboard.review.genericError")); }
    finally { setSubmitting(false); }
  };

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.5)",zIndex:2000,
      display:"flex",alignItems:"flex-end",justifyContent:"center"}}
      onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div ref={boxRef} role="dialog" aria-modal="true" aria-label="Leave a Review" style={{background:"#fff",width:"100%",maxWidth:"480px",
        borderRadius:"18px 18px 0 0",padding:"22px",maxHeight:"80vh",overflowY:"auto"}}>
        <div style={{display:"flex",justifyContent:"space-between",
          alignItems:"center",marginBottom:"6px"}}>
          <h3 style={{fontFamily:"'Manrope',sans-serif",fontSize:"20px",
            fontWeight:"700",color:"var(--wc-navy)",margin:0}}>
            {t("patientDashboard.review.title")}
          </h3>
          <button onClick={onClose} style={{background:"#f1f5f9",border:"none",
            width:"32px",height:"32px",borderRadius:"8px",cursor:"pointer",fontSize:"18px"}}>×</button>
        </div>
        <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",color:"var(--wc-muted)",
          margin:"0 0 18px"}}>
          {appt.doctors?.full_name ? appt.doctors.full_name : t("patientDashboard.review.yourDoctor")} —{" "}
          {new Date(appt.appointment_date).toLocaleDateString("en-IN",{day:"numeric",month:"long",year:"numeric"})}
        </p>

        <div style={{display:"flex",justifyContent:"center",gap:"8px",marginBottom:"18px"}}>
          {[1,2,3,4,5].map(n => (
            <span key={n} onClick={()=>setRating(n)}
              onMouseEnter={()=>setHoverRating(n)} onMouseLeave={()=>setHoverRating(0)}
              style={{fontSize:"34px",cursor:"pointer",
                color: n <= (hoverRating||rating) ? "#fbbf24" : "var(--wc-border)",
                transition:"color .1s"}}>★</span>
          ))}
        </div>

        <textarea value={text} onChange={e=>setText(e.target.value)}
          placeholder={t("patientDashboard.review.placeholder")}
          style={{width:"100%",minHeight:"90px",border:"1.5px solid var(--wc-border)",
            borderRadius:"10px",padding:"12px",fontFamily:"'Inter',sans-serif",
            fontSize:"13.5px",resize:"vertical",outline:"none"}}/>

        {error && <p style={{color:"#dc2626",fontSize:"12.5px",margin:"8px 0 0"}}>{error}</p>}

        <button onClick={submit} disabled={submitting}
          style={{width:"100%",marginTop:"16px",background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",
            color:"#fff",border:"none",borderRadius:"10px",padding:"13px",
            fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"14px",
            cursor:submitting?"default":"pointer",opacity:submitting?0.7:1}}>
          {submitting ? t("patientDashboard.review.submitting") : t("patientDashboard.review.submit")}
        </button>
      </div>
    </div>
  );
}

function PrescriptionModal({ appt, onClose }) {
  const { t } = useTranslation();
  const [items, setItems] = useState([]);
  const [imageUrl, setImageUrl] = useState(null);
  const boxRef = useRef(null);
  useModalA11y(boxRef, onClose);
  useEffect(() => {
    (async () => {
      try {
        const token = localStorage.getItem("wc4a_token");
        const res   = await fetch(`${API}/appointments/${appt.id}/prescription-items`, { headers:{ Authorization:`Bearer ${token}` }});
        const json  = await res.json();
        setItems(json.items || []);
      } catch {}
      try {
        const token = localStorage.getItem("wc4a_token");
        const res   = await fetch(`${API}/appointments/${appt.id}/prescription-image`, { headers:{ Authorization:`Bearer ${token}` }});
        const json  = await res.json();
        setImageUrl(json.url || null);
      } catch {}
    })();
  }, [appt.id]);
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.5)",zIndex:2000,
      display:"flex",alignItems:"flex-end",justifyContent:"center"}}
      onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div ref={boxRef} role="dialog" aria-modal="true" aria-label="Prescription and Notes" style={{background:"#fff",width:"100%",maxWidth:"500px",
        borderRadius:"18px 18px 0 0",padding:"22px",maxHeight:"70vh",overflowY:"auto"}}>
        <div style={{display:"flex",justifyContent:"space-between",
          alignItems:"center",marginBottom:"14px"}}>
          <h3 style={{fontFamily:"'Manrope',sans-serif",fontSize:"20px",
            fontWeight:"700",color:"var(--wc-navy)",margin:0}}>
            {t("patientDashboard.prescription.title")}
          </h3>
          <button onClick={onClose} style={{background:"#f1f5f9",border:"none",
            width:"32px",height:"32px",borderRadius:"8px",cursor:"pointer",fontSize:"18px"}}>×</button>
        </div>
        <div style={{background:"var(--wc-warm-white)",borderRadius:"10px",padding:"14px",marginBottom:"12px"}}>
          {[[t("patientDashboard.prescription.doctor"),   appt.doctors?.full_name||t("patientDashboard.card.doctorFallback")],
            [t("patientDashboard.prescription.date"),     new Date(appt.appointment_date).toLocaleDateString("en-IN",
                           {day:"numeric",month:"long",year:"numeric"})],
            [t("patientDashboard.prescription.time"),     appt.appointment_time ? `${appt.appointment_time.slice(0,5)} IST` : ""],
            [t("patientDashboard.prescription.type"),     t(`patientDashboard.type.${appt.appointment_type}`, appt.appointment_type)],
            ...(appt.appointment_type==="inperson" && appt.doctor_address
              ? [[t("patientDashboard.prescription.address"), appt.doctor_address]] : []),
            ...(appt.appointment_type==="home" && appt.patient_address
              ? [[t("patientDashboard.prescription.visitAt"), appt.patient_address]] : []),
          ].map(([l,v])=>(
            <div key={l} style={{display:"flex",gap:"12px",marginBottom:"6px"}}>
              <span style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",
                color:"#6b7688",width:"60px",flexShrink:0}}>{l}</span>
              <span style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",
                fontWeight:"600",color:"var(--wc-navy)"}}>{v}</span>
            </div>
          ))}
        </div>
        {appt.status === "rejected" && appt.rejection_reason && (
          <div style={{background:"#fef2f2",border:"1px solid #fecaca",
            borderRadius:"10px",padding:"14px",marginBottom:"12px"}}>
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",fontWeight:"700",
              color:"#991b1b",margin:"0 0 6px",textTransform:"uppercase",letterSpacing:"1px"}}>
              {t("patientDashboard.prescription.reason")}
            </p>
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",
              color:"#374151",margin:0}}>
              {appt.rejection_reason}
            </p>
          </div>
        )}
        {items.length > 0 && (
          <div style={{background:"#eff8ff",border:"1px solid #93c5fd",
            borderRadius:"10px",padding:"14px",marginBottom:"12px"}}>
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",fontWeight:"700",
              color:"var(--wc-teal)",margin:"0 0 10px",textTransform:"uppercase",letterSpacing:"1px"}}>
              {t("patientDashboard.prescription.medicines")}
            </p>
            {items.map((it,i) => (
              <div key={i} style={{marginBottom: i<items.length-1 ? "10px" : 0,
                paddingBottom: i<items.length-1 ? "10px" : 0,
                borderBottom: i<items.length-1 ? "1px solid #bae6fd" : "none"}}>
                <p style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",fontWeight:"700",
                  color:"var(--wc-navy)",margin:0}}>{it.medicine_name}</p>
                {/* Fixed (Aug 2026 — "only showing the details but
                    title not showing"): dosage/frequency/duration used
                    to be joined with " · " and no labels at all
                    (e.g. "h · 7 · 5" is meaningless without knowing
                    which number is the dosage vs frequency vs
                    duration). Each value now has its own small label,
                    only shown when that specific field actually has a
                    value. */}
                <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",color:"#374151",margin:"2px 0 0"}}>
                  {[
                    it.dosage    && `Dosage: ${it.dosage}`,
                    it.frequency && `Frequency: ${it.frequency}`,
                    it.duration  && `Duration: ${it.duration}`,
                  ].filter(Boolean).join(" · ")}
                </p>
                {it.instructions &&
                  <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"var(--wc-muted)",
                    margin:"2px 0 0",fontStyle:"italic"}}>{it.instructions}</p>}
              </div>
            ))}
          </div>
        )}
        {imageUrl && (
          <div style={{background:"#eff8ff",border:"1px solid #93c5fd",
            borderRadius:"10px",padding:"14px",marginBottom:"12px"}}>
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",fontWeight:"700",
              color:"var(--wc-teal)",margin:"0 0 10px",textTransform:"uppercase",letterSpacing:"1px"}}>
              Prescription Image
            </p>
            <a href={imageUrl} target="_blank" rel="noopener noreferrer"
              style={{display:"block",borderRadius:"8px",overflow:"hidden",border:"1px solid #bae6fd"}}>
              <img src={imageUrl} alt="Prescription" style={{width:"100%",display:"block",maxHeight:"320px",objectFit:"contain",background:"#fff"}}/>
            </a>
          </div>
        )}
        {appt.prescription ? (
          <div style={{background:"var(--wc-sage)",border:"1px solid #86efac",
            borderRadius:"10px",padding:"14px"}}>
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",fontWeight:"700",
              color:"#15803d",margin:"0 0 8px",textTransform:"uppercase",letterSpacing:"1px"}}>
              {t("patientDashboard.prescription.generalNotes")}
            </p>
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",
              color:"#374151",lineHeight:"1.7",margin:0,whiteSpace:"pre-wrap"}}>
              {appt.prescription}
            </p>
          </div>
        ) : (items.length === 0 && !imageUrl) ? (
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",
            color:"#6b7688",fontStyle:"italic",textAlign:"center",padding:"20px"}}>
            {t("patientDashboard.prescription.none")}
          </p>
        ) : null}
        <div style={{display:"flex",gap:"10px",marginTop:"16px"}}>
          <button onClick={()=>downloadPrescriptionPDF(appt, items, imageUrl)} style={{flex:1,
            padding:"12px",borderRadius:"9px",background:"#eff8ff",
            border:"1.5px solid #93c5fd",color:"var(--wc-teal)",fontFamily:"'Inter',sans-serif",
            fontWeight:"600",fontSize:"14px",cursor:"pointer"}}>
            {t("patientDashboard.prescription.downloadPdf")}
          </button>
          <button onClick={onClose} style={{flex:1,
            padding:"12px",borderRadius:"9px",background:"var(--wc-navy)",
            color:"#fff",border:"none",fontFamily:"'Inter',sans-serif",
            fontWeight:"600",fontSize:"14px",cursor:"pointer"}}>
            {t("patientDashboard.prescription.close")}
          </button>
        </div>
      </div>
    </div>
  );
}

function AppointmentCard({ appt, onCancel, onViewPrescription, hasReview, onReview, pharmacyOrderingEnabled }) {
  const { t } = useTranslation();
  const [calOpen,      setCalOpen]      = useState(false);
  const [dlSummary,    setDlSummary]    = useState(false); // true while fetching + generating PDF

  const downloadSummary = async () => {
    // Fetch the structured medicine list first, then generate the PDF
    // client-side. The prescription text is already on the appt object
    // from /appointments/my — only the items (and the prescription
    // image, if any) need a separate call.
    setDlSummary(true);
    let items = [], imageUrl = null;
    try {
      const token = localStorage.getItem("wc4a_token");
      const res   = await fetch(`${API}/appointments/${appt.id}/prescription-items`,
        { headers: { Authorization: `Bearer ${token}` } });
      const json  = await res.json();
      items = json.items || [];
    } catch {}
    try {
      const token = localStorage.getItem("wc4a_token");
      const res   = await fetch(`${API}/appointments/${appt.id}/prescription-image`,
        { headers: { Authorization: `Bearer ${token}` } });
      const json  = await res.json();
      imageUrl = json.url || null;
    } catch {}
    try {
      await downloadAppointmentSummaryPDF(appt, items, imageUrl);
    } finally {
      setDlSummary(false);
    }
  };

  const s      = STATUS_STYLES[appt.status] || STATUS_STYLES.pending;
  // Same fix as the Upcoming/Past tab bucketing above — compare the
  // full scheduled date+time, not just the date, otherwise a same-day
  // appointment is wrongly treated as already past (see the note near
  // getScheduledAt for why). This also silently disabled Cancel on
  // legitimate same-day appointments, since canCancel depends on this.
  let scheduledForIsPast;
  try {
    const t = (appt.appointment_time || "00:00:00").slice(0, 8);
    scheduledForIsPast = new Date(`${appt.appointment_date}T${t}`);
  } catch { scheduledForIsPast = new Date(appt.appointment_date); }
  const isPast = scheduledForIsPast < new Date();
  const canCancel = ["pending","approved"].includes(appt.status) && !isPast;
  const doc    = appt.doctors;

  // Video join used to be gated to a 15-minute-before window, since
  // appointments were pre-scheduled. Video bookings are now immediate/
  // on-demand (booked for "right now" when the patient submits), so
  // there's no window to gate on — Join Video is always shown as soon
  // as the appointment is approved and paid (see the condition below).

  return (
    <div className="appt-card">
      {/* Header */}
      <div style={{display:"flex",justifyContent:"space-between",
        alignItems:"flex-start",marginBottom:"10px",flexWrap:"wrap",gap:"8px"}}>
        <div>
          <h3 style={{fontSize:"16px",fontWeight:"700",color:"var(--wc-navy)",margin:"0 0 2px"}}>
            {doc?.full_name || t("patientDashboard.card.doctorFallback")}
          </h3>
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",
            color:"var(--wc-green)",fontWeight:"600",margin:0}}>
            {doc?.specialization || t("patientDashboard.card.specialistFallback")}
          </p>
        </div>
        <span style={{background:s.bg,color:s.color,fontSize:"11px",fontWeight:"700",
          padding:"3px 10px",borderRadius:"50px",fontFamily:"'Inter',sans-serif",whiteSpace:"nowrap"}}>
          {t(`patientDashboard.status.${appt.status}`, appt.status)}
        </span>
      </div>

      {/* Details grid */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"6px",
        padding:"10px",background:"var(--wc-warm-white)",borderRadius:"8px",marginBottom:"10px"}}>
        {[["📅",new Date(appt.appointment_date).toLocaleDateString("en-IN",
            {day:"numeric",month:"short",year:"numeric"})],
          ["🕐",appt.appointment_time?.slice(0,5)||""],
          ["📋",t(`patientDashboard.type.${appt.appointment_type}`, appt.appointment_type)],
          ["💰",appt.payment_amount?`₹${appt.payment_amount}`:(appt.status==="pending"?t("patientDashboard.card.feeTbc"):t("patientDashboard.card.dash"))],
        ].map(([ic,v])=>(
          <p key={ic} style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",
            color:"#374151",margin:0,display:"flex",alignItems:"center",gap:"5px"}}>
            <span>{ic}</span><span style={{fontWeight:"600"}}>{v}</span>
          </p>
        ))}
      </div>

      {appt.symptoms &&
        <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"var(--wc-muted)",
          fontStyle:"italic",marginBottom:"10px",padding:"7px 10px",
          background:"var(--wc-warm-white)",borderRadius:"7px"}}>
          "{appt.symptoms}"
        </p>}

      {appt.admin_notes &&
        <div style={{background:"var(--wc-sage)",border:"1px solid #86efac",
          borderRadius:"8px",padding:"9px 12px",marginBottom:"10px"}}>
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",
            fontWeight:"700",color:"#15803d",margin:"0 0 2px"}}>{t("patientDashboard.card.adminNote")}</p>
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",
            color:"#374151",margin:0}}>{appt.admin_notes}</p>
        </div>}

      {/* Actions */}
      <div style={{display:"flex",gap:"7px",flexWrap:"wrap",marginTop:"4px"}}>
        {/* Pay — available as soon as you book, not just after approval,
            since payment now happens right after booking rather than
            waiting on admin/doctor confirmation */}
        {["pending","approved"].includes(appt.status) && appt.payment_amount>0 &&
          !["paid","refund_pending","refunded"].includes(appt.payment_status) &&
          (!isPast || appt.appointment_type==="video") &&
          <Link to={`/patient/payment/${appt.id}`}
            className="act-btn"
            style={{background:"linear-gradient(135deg,#d97706,#b45309)",color:"#fff"}}>
            {t("patientDashboard.card.pay", { amount: appt.payment_amount })}
          </Link>}
        {/* Fee not set yet — Fixed (Aug 2026, "after doctor approve why
            payment button not showing"): appointments.py's own comment
            says this Dashboard is supposed to gate Join Video strictly
            on payment_status==="paid" (see accept_appointment's email
            logic, which already assumes that), but the Join Video
            condition below used to also fire whenever payment_amount
            was falsy — i.e. whenever a doctor's profile had no
            consultation_fee configured, appointments.py's own comment
            explicitly calls that "an admin data-quality issue", NOT a
            free consultation. The old fallback silently treated it as
            free instead: patient never saw a Pay button and joined the
            video call without paying anything. This banner replaces
            that silent bypass — the patient now sees an honest status
            instead of either a dead end or an accidental free call,
            and support has something concrete to act on (go set the
            doctor's consultation fee) rather than a bug report with no
            visible cause on the patient's end. Genuinely free visits
            (company/Family Plan sponsored) never hit this — those are
            already marked payment_status="paid" at booking time (see
            _create_appointment), so they skip straight to Join Video. */}
        {["pending","approved"].includes(appt.status) &&
          !appt.payment_amount &&
          appt.payment_status!=="paid" &&
          <span style={{padding:"8px 12px",borderRadius:"8px",background:"#fffbeb",
            border:"1px solid #fde68a",color:"#b45309",fontFamily:"'Inter',sans-serif",
            fontWeight:"600",fontSize:"12px"}}>
            {t("patientDashboard.card.feeNotSetYet", "Consultation fee not set yet — we'll notify you once it's ready to pay")}
          </span>}
        {/* Refund status */}
        {appt.payment_status==="refund_pending" &&
          <span style={{padding:"8px 12px",borderRadius:"8px",background:"#fef9c3",
            border:"1px solid #fde047",color:"#854d0e",fontFamily:"'Inter',sans-serif",
            fontWeight:"600",fontSize:"12px"}}>{t("patientDashboard.card.refundPending")}</span>}
        {appt.payment_status==="refunded" &&
          <span style={{padding:"8px 12px",borderRadius:"8px",background:"var(--wc-sage)",
            border:"1px solid #86efac",color:"#15803d",fontFamily:"'Inter',sans-serif",
            fontWeight:"600",fontSize:"12px"}}>{t("patientDashboard.card.refunded")}</span>}
        {/* Join video — no timing gate. Video consultations are
            on-demand (booked for "right now" with no fixed slot), so
            "is this appointment in the past" doesn't apply the way it
            does for a scheduled in-person/home visit. As soon as the
            doctor accepts and payment is settled, the button shows —
            that's the only thing that should gate it.
            Fixed (Aug 2026): removed the "|| !appt.payment_amount"
            fallback — see the fee-not-set banner above for why. This
            now matches what appointments.py's accept_appointment
            comment already assumed was happening. */}
        {appt.status==="approved" &&
          appt.payment_status==="paid" &&
          appt.appointment_type==="video" && (
            <Link to={`/patient/video/${appt.id}`}
              className="act-btn"
              style={{background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",color:"#fff"}}>
              {t("patientDashboard.card.joinVideo")}
            </Link>
          )}
        {/* Add to Calendar — only makes sense once a doctor has actually
            confirmed the slot, same condition as Join Video */}
        {appt.status==="approved" && !isPast &&
          <div style={{position:"relative"}}>
            <button onClick={()=>setCalOpen(v=>!v)}
              className="act-btn"
              style={{background:"#fffbeb",border:"1.5px solid #fde68a",color:"#b45309"}}>
              {t("patientDashboard.card.addToCalendar")}
            </button>
            {calOpen && (
              <div style={{position:"absolute",top:"calc(100% + 4px)",left:0,zIndex:50,
                background:"#fff",border:"1px solid var(--wc-border)",borderRadius:"10px",
                boxShadow:"0 8px 24px rgba(18,59,74,.14)",minWidth:"180px",overflow:"hidden"}}>
                <button onClick={()=>{ downloadICS(appt); setCalOpen(false); }}
                  style={{display:"block",width:"100%",textAlign:"left",padding:"10px 14px",
                    border:"none",background:"transparent",cursor:"pointer",
                    fontFamily:"'Inter',sans-serif",fontSize:"13px",color:"#374151"}}>
                  {t("patientDashboard.card.downloadIcs")}
                </button>
                <a href={googleCalendarUrl(appt)} target="_blank" rel="noreferrer"
                  onClick={()=>setCalOpen(false)}
                  style={{display:"block",width:"100%",textAlign:"left",padding:"10px 14px",
                    fontFamily:"'Inter',sans-serif",fontSize:"13px",color:"#374151",
                    textDecoration:"none",borderTop:"1px solid #f1f5f9"}}>
                  {t("patientDashboard.card.googleCalendar")}
                </a>
              </div>
            )}
          </div>}
        {/* Paid badge */}
        {appt.payment_status==="paid" &&
          <span style={{padding:"8px 12px",borderRadius:"8px",background:"var(--wc-sage)",
            border:"1px solid #86efac",color:"#15803d",fontFamily:"'Inter',sans-serif",
            fontWeight:"600",fontSize:"12px"}}>{t("patientDashboard.card.paid")}</span>}
        {/* View prescription */}
        {appt.status==="completed" &&
          <button onClick={()=>onViewPrescription(appt)}
            className="act-btn"
            style={{background:"#eff8ff",border:"1.5px solid #93c5fd",color:"var(--wc-teal)"}}>
            {t("patientDashboard.card.prescription")}
          </button>}
        {/* Send prescription to pharmacy — typed medicines or an
            uploaded prescription image both count. Also gated on
            pharmacyOrderingEnabled: this button used to show up even
            when admin had "Show Medicine Orders to patients" switched
            off and no pharmacy configured yet, sending patients to an
            order flow with nowhere for the order to go. */}
        {appt.status==="completed" && pharmacyOrderingEnabled && ((appt.prescription_items||[]).length > 0 || appt.prescription_image_path) &&
          <Link to="/patient/pharmacy-orders"
            className="act-btn"
            style={{background:"#fdf4ff",border:"1.5px solid #e9d5ff",color:"#7e22ce",textDecoration:"none",display:"inline-flex",alignItems:"center"}}>
            💊 Send to Pharmacy
          </Link>}
        {/* Download appointment summary PDF */}
        {appt.status==="completed" &&
          <button onClick={downloadSummary} disabled={dlSummary}
            className="act-btn"
            style={{background:"var(--wc-sage)",border:"1.5px solid #86efac",color:"var(--wc-green)",
              opacity: dlSummary ? 0.7 : 1, cursor: dlSummary ? "wait" : "pointer"}}>
            {dlSummary ? t("patientDashboard.card.generating") : t("patientDashboard.card.summaryPdf")}
          </button>}
        {/* Review */}
        {appt.status==="completed" && (
          hasReview ? (
            <span style={{padding:"8px 12px",borderRadius:"8px",background:"var(--wc-sage)",
              border:"1px solid #86efac",color:"#15803d",fontFamily:"'Inter',sans-serif",
              fontWeight:"600",fontSize:"12px"}}>{t("patientDashboard.card.reviewed")}</span>
          ) : (
            <button onClick={()=>onReview(appt)}
              className="act-btn"
              style={{background:"#fffbeb",border:"1.5px solid #fde68a",color:"#b45309"}}>
              {t("patientDashboard.card.leaveReview")}
            </button>
          )
        )}
        {/* Re-book */}
        {["completed","cancelled","rejected"].includes(appt.status) && doc &&
          <Link to={`/doctors?rebook=${appt.doctor_id}`}
            className="act-btn"
            style={{background:"var(--wc-warm-white)",border:"1.5px solid var(--wc-border)",color:"var(--wc-muted)"}}>
            {t("patientDashboard.card.rebook")}
          </Link>}
        {/* Cancel */}
        {canCancel &&
          <button onClick={()=>onCancel(appt.id)}
            className="act-btn"
            style={{background:"#fff",border:"1.5px solid #fecaca",color:"#dc2626"}}>
            {t("patientDashboard.card.cancel")}
          </button>}
      </div>
    </div>
  );
}

export default function PatientDashboard() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get("tab") || "upcoming";
  const setTab = (id) => setSearchParams({ tab: id });
  const [prescAppt,    setPrescAppt]    = useState(null);
  const [unreadCount,  setUnreadCount]  = useState(0);
  const [reviewedIds,  setReviewedIds]  = useState(new Set());
  const [reviewAppt,   setReviewAppt]   = useState(null); // appointment currently being reviewed
  const [pharmacyOrderingEnabled, setPharmacyOrderingEnabled] = useState(false);
  const [labTestOrderingEnabled, setLabTestOrderingEnabled] = useState(false);
  // Fixed (Aug 2026 — "family plan, my waitlist, payments these must
  // be in admin control"): same on/off-until-admin-enables pattern as
  // pharmacyOrderingEnabled/labTestOrderingEnabled above, extended to
  // these three tiles (see patient_dashboard_settings.py). Off by
  // default so nothing changes visually until admin explicitly turns
  // each one on from the admin panel.
  const [familyPlanEnabled, setFamilyPlanEnabled] = useState(false);
  const [waitlistEnabled, setWaitlistEnabled] = useState(false);
  const [paymentsEnabled, setPaymentsEnabled] = useState(false);
  // Set on login (see Login.jsx handleSuccess) when this patient's
  // account only has a system-generated placeholder password — shows
  // the "here's your Patient ID, set a password" popup once, right
  // after the dashboard has loaded, per the client's requested flow.
  const [pendingPwSetup, setPendingPwSetup] = useState(null);
  const [weightOpen, setWeightOpen] = useState(false);
  useEffect(() => {
    setPendingPwSetup(consumePendingPasswordSetup());
  }, []);
  // "Past" tab is fetched separately with real pagination (see
  // GET /appointments/my/past in routes/appointments.py) — it's the
  // one tab that grows without bound over a patient's history.
  // Upcoming/Cancelled and the stat cards still use the single full
  // fetch below, since they're naturally small/bounded and the stat
  // cards need the complete set to count correctly.
  const [pastAppts, setPastAppts] = useState([]);
  const [pastTotal, setPastTotal] = useState(0);
  const [pastLoading, setPastLoading] = useState(false);
  const [pastPage, setPastPage] = useState(1);
  const [pastTotalPages, setPastTotalPages] = useState(1);
  const PAST_PAGE_SIZE = 10;

  const fetchPastAppointments = async (p = pastPage) => {
    setPastLoading(true);
    try {
      const token = localStorage.getItem("wc4a_token");
      const res = await fetch(`${API}/appointments/my/past?page=${p}&page_size=${PAST_PAGE_SIZE}`, { headers:{ Authorization:`Bearer ${token}` }});
      const json = await res.json();
      setPastAppts(json.appointments || []);
      setPastTotal(json.total || 0);
      setPastTotalPages(Math.max(1, Math.ceil((json.total||0)/PAST_PAGE_SIZE)));
    } catch { setPastAppts([]); }
    finally { setPastLoading(false); }
  };

  // Fixed (Aug 2026 — new "Health Summary" feature): pulls together
  // everything a new doctor / emergency clinician / travel situation
  // would actually need — health profile (allergies, conditions,
  // current meds, past surgeries) plus every prescribed medicine
  // across the patient's FULL history, not just the currently-loaded
  // page of "Past" appointments. Fetches its own complete past-
  // appointments list with page_size=100 (the backend's own cap —
  // see my_past_appointments in routes/appointments.py) specifically
  // for this, rather than reusing pastAppts (which is intentionally
  // paginated at 10/page for the on-screen tab and would silently
  // produce an incomplete summary for anyone with more than one page
  // of history).
  const [generatingHealthSummary, setGeneratingHealthSummary] = useState(false);
  const handleDownloadHealthSummary = async () => {
    setGeneratingHealthSummary(true);
    try {
      const token = localStorage.getItem("wc4a_token");
      const headers = { Authorization: `Bearer ${token}` };

      const [profileRes, pastRes] = await Promise.allSettled([
        fetch(`${API}/health-profile`, { headers }).then(r => r.json()),
        fetch(`${API}/appointments/my/past?page=1&page_size=100`, { headers }).then(r => r.json()),
      ]);
      const healthProfile = profileRes.status === "fulfilled" ? profileRes.value : {};
      const pastList = pastRes.status === "fulfilled" ? (pastRes.value.appointments || []) : [];

      const completed = pastList.filter(a => a.status === "completed");
      const withPrescriptions = await Promise.allSettled(
        completed.map(a =>
          fetch(`${API}/appointments/${a.id}/prescription-items`, { headers })
            .then(r => r.json())
            .then(json => ({ appointment: a, items: json.items || [] }))
        )
      );
      const prescriptionsByAppointment = withPrescriptions
        .filter(r => r.status === "fulfilled" && r.value.items.length > 0)
        .map(r => r.value);

      downloadHealthSummaryPDF(healthProfile, prescriptionsByAppointment, user?.name);
    } catch {
      showToast("Couldn't generate the summary — please try again.", "error");
    } finally {
      setGeneratingHealthSummary(false);
    }
  };

  useEffect(() => {
    if (tab === "past") { setPastPage(1); fetchPastAppointments(1); }
  }, [tab]);

  useEffect(() => {
    document.title = "My Dashboard — We Care 4 'all'";
    fetchAppointments();
    fetchPastAppointments(1); // so the "Past" tab's count badge is accurate immediately, not just after visiting it
    fetchUnread();
    fetchMyReviews();
    const t = setInterval(fetchUnread, 30000);
    (async () => {
      try {
        const token = localStorage.getItem("wc4a_token");
        const res  = await fetch(`${API}/pharmacy-settings`, { headers:{ Authorization:`Bearer ${token}` }});
        const json = await res.json();
        setPharmacyOrderingEnabled(!!json.patient_ordering_enabled);
      } catch {}
      try {
        const token = localStorage.getItem("wc4a_token");
        const res  = await fetch(`${API}/lab-settings`, { headers:{ Authorization:`Bearer ${token}` }});
        const json = await res.json();
        setLabTestOrderingEnabled(!!json.patient_ordering_enabled);
      } catch {}
      try {
        const token = localStorage.getItem("wc4a_token");
        const res  = await fetch(`${API}/patient-dashboard-settings`, { headers:{ Authorization:`Bearer ${token}` }});
        const json = await res.json();
        setFamilyPlanEnabled(!!json.family_plan_enabled);
        setWaitlistEnabled(!!json.waitlist_enabled);
        setPaymentsEnabled(!!json.payments_enabled);
      } catch {}
    })();
    return () => clearInterval(t);
  }, []);

  const fetchMyReviews = async () => {
    try {
      const token = localStorage.getItem("wc4a_token");
      const res   = await fetch(`${API}/reviews/my`,
        { headers:{ Authorization:`Bearer ${token}` }});
      const json  = await res.json();
      setReviewedIds(new Set((json.reviews||[]).map(r=>r.appointment_id)));
    } catch {}
  };

  const fetchUnread = async () => {
    try {
      const token = localStorage.getItem("wc4a_token");
      const res   = await fetch(`${API}/chat/unread-count`,
        { headers:{ Authorization:`Bearer ${token}` }});
      const json  = await res.json();
      setUnreadCount(json.count || 0);
    } catch {}
  };

  const fetchAppointments = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("wc4a_token");
      const res   = await fetch(`${API}/appointments/my`,
        {headers:{Authorization:`Bearer ${token}`}});
      const json  = await res.json();
      setAppointments(json.appointments||[]);
    } catch { setAppointments([]); }
    finally { setLoading(false); }
  };

  const cancelAppointment = async (id) => {
    if (!window.confirm(t("patientDashboard.confirmCancel"))) return;
    try {
      const token = localStorage.getItem("wc4a_token");
      const res   = await fetch(`${API}/appointments/${id}/cancel`,
        {method:"PUT",headers:{Authorization:`Bearer ${token}`}});
      if (res.ok) fetchAppointments();
      else showToast(t("patientDashboard.cancelFailed"), "error");
    } catch { showToast(t("patientDashboard.genericError"), "error"); }
  };

  // Bug fixed here: this used to compare new Date(a.appointment_date)
  // — parsed as UTC midnight on that date — against `now`. Since IST is
  // UTC+5:30, UTC midnight on today's date has already passed by the
  // time anyone in India is awake, so ANY appointment scheduled for
  // later today was being misfiled as "Past" the instant it was
  // created — which is exactly why a same-day video appointment
  // disappeared from Upcoming and hid its Join Video button. Compare
  // the full scheduled date+time instead of just the date.
  const getScheduledAt = (a) => {
    try {
      const t = (a.appointment_time || "00:00:00").slice(0, 8);
      return new Date(`${a.appointment_date}T${t}`);
    } catch { return new Date(a.appointment_date); }
  };
  const now = new Date();

  // Video appointments are instant-booked (appointment_time is just
  // "whenever the patient clicked book", not a real future slot) — so
  // "has the original timestamp passed?" doesn't mean the consultation
  // actually happened. A video appointment the doctor just accepted
  // should show as Upcoming (joinable) regardless of how much clock
  // time has passed since booking, right up until it's actually
  // completed. In-person/home visits DO have a genuine future-scheduled
  // slot, so the datetime comparison still applies to those.
  const isUpcoming = (a) => {
    if (["cancelled","rejected"].includes(a.status)) return false;
    if (a.appointment_type === "video") return a.status !== "completed";
    return getScheduledAt(a) >= now;
  };
  const isPast = (a) => {
    // No longer used to derive the "past" list here (that's fetched
    // from GET /appointments/my/past now — see pastAppts above) but
    // kept as the reference definition that backend endpoint's
    // docstring mirrors, so the two stay traceable to each other.
    if (["cancelled","rejected"].includes(a.status)) return false;
    if (a.appointment_type === "video") return a.status === "completed";
    return getScheduledAt(a) < now;
  };

  const upcoming = appointments.filter(isUpcoming);
  const cancelled= appointments.filter(a => ["cancelled","rejected"].includes(a.status));
  // "Past" no longer derives from the full `appointments` array — see
  // the pastAppts state + fetchPastAppointments above, fetched fresh
  // from its own paginated endpoint whenever that tab is selected.
  const displayed = tab === "upcoming" ? upcoming : tab === "cancelled" ? cancelled : pastAppts;

  const STATS = [
    {label:t("patientDashboard.stats.total"),    value:appointments.length, icon:"📋",color:"var(--wc-teal)"},
    {label:t("patientDashboard.stats.upcoming"), value:upcoming.length,      icon:"📅",color:"var(--wc-green)"},
    {label:t("patientDashboard.stats.completed"),value:appointments.filter(a=>a.status==="completed").length,icon:"✅",color:"#7c3aed"},
    {label:t("patientDashboard.stats.cancelled"),value:appointments.filter(a=>["cancelled","rejected"].includes(a.status)).length,icon:"❌",color:"#be123c"},
  ];

  return (
    <div className="pd">
      <style>{G}</style>

      {pendingPwSetup && (
        <SetPasswordPopup
          patientId={pendingPwSetup.patientId || user?.patient_id}
          onDone={() => setPendingPwSetup(null)}
        />
      )}
      {weightOpen && <WeightLossModal onClose={() => setWeightOpen(false)} />}

      {/* Header */}
      <div style={{background:"linear-gradient(135deg,var(--wc-navy),var(--wc-navy-mid))",padding:"20px 16px 24px"}}>
        <div style={{maxWidth:"1100px",margin:"0 auto"}}>
          <div style={{display:"flex",justifyContent:"space-between",
            alignItems:"flex-start",flexWrap:"wrap",gap:"12px",marginBottom:"14px"}}>
            <div>
              <Link to="/" style={{textDecoration:"none"}}>
                <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",
                  color:"rgba(255,255,255,.5)",marginBottom:"3px"}}>{t("patientDashboard.welcomeBack")}</p>
              </Link>
              <h1 style={{fontSize:"clamp(20px,3vw,28px)",fontWeight:"700",
                color:"#fff",margin:0}}>
                {user?.name||user?.email||"Patient"}
              </h1>
            </div>
            <div style={{display:"flex",gap:"8px",flexWrap:"wrap",alignItems:"center"}}>
              <NotificationBell/>
              <Link to="/doctors" style={{padding:"8px 16px",borderRadius:"8px",
                background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",
                color:"#fff",fontFamily:"'Inter',sans-serif",
                fontWeight:"600",fontSize:"13px"}}>
                {t("patientDashboard.bookBtn")}
              </Link>
              <Link to="/patient/chat" style={{padding:"8px 14px",borderRadius:"8px",
                background:"rgba(255,255,255,.10)",
                border:"1px solid rgba(255,255,255,.20)",
                color:"#fff",fontFamily:"'Inter',sans-serif",fontSize:"13px",
                display:"inline-flex",alignItems:"center",gap:"6px",position:"relative"}}>
                {t("patientDashboard.messages")}
                {unreadCount > 0 && (
                  <span style={{background:"#dc2626",color:"#fff",fontSize:"10px",
                    fontWeight:"700",padding:"1px 6px",borderRadius:"50px",
                    minWidth:"18px",textAlign:"center",lineHeight:"16px"}}>
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </Link>
              <Link to="/patient/profile" style={{padding:"8px 14px",borderRadius:"8px",
                background:"rgba(255,255,255,.10)",
                border:"1px solid rgba(255,255,255,.20)",
                color:"#fff",fontFamily:"'Inter',sans-serif",fontSize:"13px"}}>
                {t("patientDashboard.profile")}
              </Link>
              <button onClick={()=>{logout();navigate("/");}} style={{
                padding:"8px 13px",borderRadius:"8px",background:"transparent",
                border:"1px solid rgba(255,255,255,.20)",
                color:"rgba(255,255,255,.65)",fontFamily:"'Inter',sans-serif",
                fontSize:"13px",cursor:"pointer"}}>
                {t("patientDashboard.logout")}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div style={{maxWidth:"1100px",margin:"0 auto",padding:"18px 14px 40px"}}>
        {/* Stats */}
        <div className="stat-grid">
          {STATS.map(({label,value,icon,color})=>(
            <div key={label} style={{background:"#fff",border:"1px solid var(--wc-border)",
              borderRadius:"12px",padding:"14px 16px",textAlign:"center",
              boxShadow:"0 2px 8px rgba(18,59,74,.05)"}}>
              <div style={{fontSize:"20px",marginBottom:"5px"}}>{icon}</div>
              <p style={{fontFamily:"'Manrope',sans-serif",fontSize:"26px",
                fontWeight:"700",color,margin:"0 0 2px",lineHeight:1}}>{loading ? "…" : value}</p>
              <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",
                color:"#6b7688",margin:0}}>{label}</p>
            </div>
          ))}
        </div>

        {/* Quick actions */}
        <div style={{marginBottom:"22px"}}>
          <h2 style={{fontSize:"18px",fontWeight:"700",color:"var(--wc-navy)",marginBottom:"12px"}}>
            {t("patientDashboard.quickActions")}
          </h2>
          <div className="quick-grid">
            {[{to:"/doctors",            icon:"🔍",label:t("patientDashboard.quick.findDoctor")},
              {to:"/doctors?type=video", icon:"🎥",label:t("patientDashboard.quick.videoConsult")},
              // Fixed (Aug 2026 — "y 2 home visit"): these two tiles
              // both used the SAME translation key (homeVisit →
              // "Home Visit"), even though they link to genuinely
              // different features — this one is a doctor consultation
              // booked at the patient's home (part of the regular
              // doctor-booking flow, filtered by type=home), the other
              // (further below) is the separate Home Healthcare
              // services module (nursing/physiotherapy/post-surgery
              // care, non-doctor staff). Looked like an accidental
              // duplicate tile because the label was identical; it was
              // actually just an unclear label on two real features.
              {to:"/doctors?type=home",  icon:"🏠",label:t("patientDashboard.quick.homeVisitDoctor")},
              {to:"/patient/profile",    icon:"👤",label:t("patientDashboard.quick.myProfile")},
              {to:"/patient/family-members",icon:"👨‍👩‍👧",label:t("patientDashboard.quick.familyMembers")},
              {to:"/patient/health-profile",icon:"🩺",label:t("patientDashboard.quick.healthProfile")},
              {to:"/patient/documents",icon:"📄",label:t("patientDashboard.quick.myDocuments")},
              {to:"/patient/health-locker",icon:"🗂️",label:"Health Locker"},
              // Lab Tests — only shown once admin has real lab partners
              // onboarded and ready to receive bookings (see
              // GET /lab-settings — same toggle pattern as pharmacy
              // ordering below).
              ...(labTestOrderingEnabled ? [{to:"/patient/lab-tests",icon:"🧪",label:"Lab Tests"}] : []),
              // Fixed (Aug 2026 — "family plan, my waitlist, payments
              // these must be in admin control"): same admin-toggle
              // gating as Lab Tests/Medicine Orders above — was always
              // shown unconditionally before this.
              ...(familyPlanEnabled ? [{to:"/patient/family-plan",icon:"💚",label:"Family Plan"}] : []),
              ...(waitlistEnabled ? [{to:"/patient/waitlist",icon:"🔔",label:t("patientDashboard.quick.myWaitlist")}] : []),
              // Hidden entirely until admin turns this on (see Admin → Pharmacy
              // toggle) — no point showing patients an order option with no
              // pharmacy actually ready to receive it.
              ...(pharmacyOrderingEnabled ? [{to:"/patient/pharmacy-orders",icon:"💊",label:t("patientDashboard.quick.pharmacyOrders")}] : []),
              {to:"/patient/chat",         icon:"💬",label:t("patientDashboard.quick.messages")},
              ...(paymentsEnabled ? [{to:"/patient/payments",     icon:"💳",label:t("patientDashboard.quick.payments")}] : []),
              {to:"/home-healthcare",      icon:"🏠",label:t("patientDashboard.quick.homeHealthcare")},
              {to:"/patient/home-bookings",icon:"📋",label:t("patientDashboard.quick.myVisits")},
              {to:"/patient/physiotherapy",icon:"🏃",label:"Physiotherapy"},
              {to:"/contact",              icon:"📞",label:t("patientDashboard.quick.getHelp")},
            ].map(({to,icon,label})=>(
              <Link key={label} to={to} className="quick-btn">
                <span style={{fontSize:"22px"}}>{icon}</span>
                <span style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",
                  fontWeight:"600",color:"#374151"}}>{label}</span>
              </Link>
            ))}
            <button type="button" className="quick-btn" onClick={() => setWeightOpen(true)}
              style={{ cursor: "pointer", font: "inherit" }}>
              <span style={{fontSize:"22px"}}>⚖️</span>
              <span style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",
                fontWeight:"600",color:"#374151"}}>Weight Management</span>
            </button>
          </div>
        </div>

        {/* Appointments */}
        <div>
          <div style={{display:"flex",justifyContent:"space-between",
            alignItems:"center",marginBottom:"12px",flexWrap:"wrap",gap:"8px"}}>
            <h2 style={{fontSize:"20px",fontWeight:"700",color:"var(--wc-navy)",margin:0}}>
              {t("patientDashboard.myAppointments")}
            </h2>
            {appointments.length > 0 &&
              <div style={{display:"flex",gap:"8px",flexWrap:"wrap"}}>
                <button onClick={()=>downloadAppointmentHistoryPDF(appointments, user?.name)}
                  style={{display:"flex",alignItems:"center",gap:"6px",padding:"7px 14px",
                    borderRadius:"8px",background:"#fff",border:"1px solid var(--wc-border)",
                    color:"#374151",fontFamily:"'Inter',sans-serif",fontWeight:"600",
                    fontSize:"12.5px",cursor:"pointer"}}>
                  {t("patientDashboard.downloadHistory")}
                </button>
                {/* New (Aug 2026) — one consolidated document combining
                    Health Profile + every prescribed medicine across
                    the patient's full history, meant to actually be
                    handed to a new doctor or used in an emergency —
                    the existing "Download History" button only ever
                    lists appointment metadata, no medical content. */}
                <button onClick={handleDownloadHealthSummary} disabled={generatingHealthSummary}
                  style={{display:"flex",alignItems:"center",gap:"6px",padding:"7px 14px",
                    borderRadius:"8px",background:"var(--wc-sage)",border:"1px solid #86efac",
                    color:"var(--wc-green)",fontFamily:"'Inter',sans-serif",fontWeight:"700",
                    fontSize:"12.5px",cursor:generatingHealthSummary?"wait":"pointer"}}>
                  📄 {generatingHealthSummary ? "Generating…" : "Health Summary (PDF)"}
                </button>
              </div>}
          </div>
          <div className="tab-row" style={{marginBottom:"14px"}}>
            {[["upcoming",t("patientDashboard.tabs.upcoming",{count:loading?"…":upcoming.length})],
              ["past",t("patientDashboard.tabs.past",{count:loading?"…":pastTotal})],
              ["cancelled",t("patientDashboard.tabs.cancelled",{count:loading?"…":cancelled.length})],
            ].map(([t2,l])=>(
              <Link key={t2} to={`?tab=${t2}`}
                className={`tab-btn${tab===t2?" active":""}`}>{l}</Link>
            ))}
          </div>

          {(tab==="past" ? pastLoading : loading) ? (
            <div style={{padding:"48px 0",textAlign:"center"}}>
              <div className="spin"/>
              <p style={{fontFamily:"'Inter',sans-serif",color:"#6b7688",
                marginTop:"12px",fontSize:"14px"}}>{t("patientDashboard.loading")}</p>
            </div>
          ) : displayed.length === 0 ? (
            <div style={{padding:"48px 20px",textAlign:"center",background:"#fff",
              borderRadius:"14px",border:"1px solid var(--wc-border)"}}>
              <div style={{fontSize:"40px",marginBottom:"12px"}}>📅</div>
              <h3 style={{fontSize:"18px",fontWeight:"700",color:"var(--wc-navy)",marginBottom:"7px"}}>
                {tab==="upcoming" ? t("patientDashboard.empty.upcomingTitle") : tab==="cancelled" ? t("patientDashboard.empty.cancelledTitle") : t("patientDashboard.empty.pastTitle")}
              </h3>
              <p style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",
                color:"var(--wc-muted)",marginBottom:"18px"}}>
                {tab==="upcoming"
                  ? t("patientDashboard.empty.upcomingDesc")
                  : tab==="cancelled"
                  ? t("patientDashboard.empty.cancelledDesc")
                  : t("patientDashboard.empty.pastDesc")}
              </p>
              {tab==="upcoming" &&
                <Link to="/doctors" style={{display:"inline-flex",alignItems:"center",
                  gap:"8px",background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",
                  color:"#fff",fontFamily:"'Inter',sans-serif",fontWeight:"600",
                  fontSize:"14px",padding:"12px 24px",borderRadius:"8px"}}>
                  {t("patientDashboard.empty.findDoctorBtn")}
                </Link>}
            </div>
          ) : (
            <div style={{display:"flex",flexDirection:"column",gap:"12px"}}>
              {displayed.map(appt => (
                <AppointmentCard
                  key={appt.id}
                  appt={appt}
                  onCancel={cancelAppointment}
                  onViewPrescription={setPrescAppt}
                  hasReview={reviewedIds.has(appt.id)}
                  onReview={setReviewAppt}
                  pharmacyOrderingEnabled={pharmacyOrderingEnabled}
                />
              ))}
            </div>
          )}
          {tab==="past" && pastTotalPages>1 && (
            <div style={{display:"flex",justifyContent:"center",alignItems:"center",gap:"10px",marginTop:"14px"}}>
              <button disabled={pastPage<=1||pastLoading}
                style={{padding:"7px 16px",borderRadius:"8px",border:"1.5px solid var(--wc-border)",background:"#fff",
                  fontFamily:"'Inter',sans-serif",fontSize:"12.5px",cursor:pastPage<=1||pastLoading?"not-allowed":"pointer",
                  opacity:pastPage<=1||pastLoading?0.5:1}}
                onClick={()=>{ const p=pastPage-1; setPastPage(p); fetchPastAppointments(p); }}>← Prev</button>
              <span style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",color:"var(--wc-muted)"}}>
                Page {pastPage} of {pastTotalPages}
              </span>
              <button disabled={pastPage>=pastTotalPages||pastLoading}
                style={{padding:"7px 16px",borderRadius:"8px",border:"1.5px solid var(--wc-border)",background:"#fff",
                  fontFamily:"'Inter',sans-serif",fontSize:"12.5px",cursor:pastPage>=pastTotalPages||pastLoading?"not-allowed":"pointer",
                  opacity:pastPage>=pastTotalPages||pastLoading?0.5:1}}
                onClick={()=>{ const p=pastPage+1; setPastPage(p); fetchPastAppointments(p); }}>Next →</button>
            </div>
          )}
        </div>
      </div>

      {prescAppt && (
        <PrescriptionModal
          appt={prescAppt}
          onClose={() => setPrescAppt(null)}
        />
      )}
      {reviewAppt && (
        <ReviewModal
          appt={reviewAppt}
          onClose={() => setReviewAppt(null)}
          onSubmitted={() => { setReviewAppt(null); fetchMyReviews(); }}
        />
      )}
    </div>
  );
}
