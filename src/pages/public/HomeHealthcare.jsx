/**
 * HomeHealthcare.jsx — Public service catalog + booking form
 * Booking works fully without login (Aug 2026 client request) — only
 * paying requires it, gated by LoginRequiredModal inside SuccessModal.
 * If login redirects the guest away mid-payment, ?booking=<id> resumes
 * the exact same payment step on return (see the useEffect below).
 */
import { DataNotice } from "../../components/DataConsent";
import { usePolicyConsent, policyAcceptedLine } from "../../components/PolicyConsentModal";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useTranslation } from "react-i18next";
import { RoleModal } from "../../components/RoleModal";
import { LoginRequiredModal } from "../../components/LoginRequiredModal";
import SEO, { breadcrumbJsonLd } from "../../components/SEO";
import SeoGuide from "../../components/SeoGuide";
import { PAGE_KEYWORDS } from "../../constants/seoKeywords";
import ManualUpiPayment from "../../components/ManualUpiPayment";
import MedicineDeliveryModal, { MedicineSuccessModal, isMedicineService } from "../../components/MedicineDelivery";
import { loadRazorpayScript, openRazorpayCheckout, razorpayFailureMessage } from "../../utils/razorpayCheckout";
import QuickEnquiryForm from "../../components/QuickEnquiryForm";
import { scrollToHashWhenReady } from "../../utils/scrollToHash";
import { fetchWithRetry } from "../../utils/fetchRetry";
import ListSkeleton from "../../components/ListSkeleton";

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

const G = `
.hh{font-family:'Inter',sans-serif;color:#1e293b;overflow-x:hidden;background:#f0f6fc;}
.hh *{box-sizing:border-box;} .hh a{text-decoration:none;}
.hh h1,.hh h2,.hh h3{font-family:'Manrope',sans-serif;}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
.svc-card{background:#fff;border:1.5px solid var(--wc-border);border-radius:16px;
  padding:20px;cursor:pointer;transition:all .25s;
  box-shadow:0 2px 10px rgba(18,59,74,.06);}
.svc-card:hover{transform:translateY(-4px);box-shadow:0 12px 32px rgba(18,59,74,.13);
  border-color:#86efac;}
.svc-card.selected{border-color:var(--wc-green);background:var(--wc-sage);
  box-shadow:0 0 0 3px rgba(91,158,50,.12);}
.hh-hero-cards{display:grid;grid-template-columns:1fr;gap:12px;margin-top:28px;}
@media(min-width:720px){.hh-hero-cards{grid-template-columns:repeat(3,1fr);}}
.hh-hero-card{display:block;width:100%;text-align:left;cursor:pointer;
  background:rgba(255,255,255,.10);border:1px solid rgba(255,255,255,.18);
  border-radius:14px;padding:16px 16px 14px;color:#fff;font-family:'Inter',sans-serif;
  transition:background .2s,border-color .2s,transform .2s;}
.hh-hero-card:hover,.hh-hero-card:focus-visible{background:rgba(255,255,255,.16);
  border-color:rgba(134,239,172,.7);transform:translateY(-2px);outline:none;}
.hh-section{scroll-margin-top:88px;}
.hh-section.hh-highlight{outline:2px solid var(--wc-green);outline-offset:8px;border-radius:12px;}
.book-inp{width:100%;border:1.5px solid var(--wc-border);border-radius:9px;
  padding:11px 14px;font-family:'Inter',sans-serif;font-size:14px;
  color:#1e293b;background:var(--wc-warm-white);outline:none;transition:all .2s;
  -webkit-appearance:none;}
.book-inp:focus{border-color:var(--wc-green);background:#fff;
  box-shadow:0 0 0 3px rgba(91,158,50,.09);}
.book-lbl{display:block;font-size:12px;font-weight:600;
  color:#374151;margin-bottom:5px;}
.book-btn{width:100%;background:linear-gradient(135deg,var(--wc-green),var(--wc-green-dark));
  color:#fff;font-family:'Inter',sans-serif;font-weight:700;font-size:15px;
  padding:14px;border-radius:10px;border:none;cursor:pointer;
  box-shadow:0 4px 18px rgba(91,158,50,.38);transition:all .25s;}
.book-btn:hover{transform:translateY(-1px);}
.book-btn:disabled{opacity:.6;cursor:not-allowed;transform:none;}
/* Grid */
.svc-grid{display:grid;grid-template-columns:1fr;gap:14px;}
@media(min-width:500px){.svc-grid{grid-template-columns:repeat(2,1fr);}}
@media(min-width:900px){.svc-grid{grid-template-columns:repeat(3,1fr);}}
/* Form grid */
.form-grid{display:grid;grid-template-columns:1fr;gap:12px;}
@media(min-width:560px){
  .form-grid{grid-template-columns:1fr 1fr;}
  .form-full{grid-column:span 2;}
}
/* Modal */
.modal-bg{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:2000;
  display:flex;align-items:flex-end;justify-content:center;padding:0;}
.modal-box{background:#fff;width:100%;max-width:560px;
  border-radius:20px 20px 0 0;max-height:92vh;overflow-y:auto;}
@media(min-width:640px){
  .modal-bg{align-items:center;padding:16px;}
  .modal-box{border-radius:18px;}
}
`;

const TIME_SLOTS = [
  "Morning (8AM–12PM)",
  "Afternoon (12PM–4PM)",
  "Evening (4PM–8PM)",
  "Night (8PM–8AM)",
];

// Mirrors calculate_price() in the backend (app/routes/home_healthcare.py)
// so the patient sees the real total *before* confirming, not just the
// static base price — and finds out after booking. Keep both in sync if
// the pricing rules ever change.
export function estimatePrice(svc, { booking_date, time_slot, duration_hours, session_count }) {
  if (!svc) return 0;
  let price = parseFloat(svc.base_price) || 0;

  if (duration_hours && svc.price_unit === "per_hour") {
    price *= Number(duration_hours);
  }

  let isWeekend = false;
  if (booking_date) {
    const d = new Date(booking_date + "T00:00:00");
    const day = d.getDay(); // 0=Sun, 6=Sat
    isWeekend = day === 0 || day === 6;
  }
  const weekendMultiplier = parseFloat(svc.weekend_multiplier) || 1;
  if (isWeekend && weekendMultiplier > 1) price *= weekendMultiplier;

  const nightExtra = parseFloat(svc.night_extra) || 0;
  if (nightExtra > 0 && (time_slot || "").toLowerCase().startsWith("night")) {
    price += nightExtra;
  }

  // Session Count — the whole per-session total above × number of
  // sessions booked. Matches calculate_price()'s session_count handling
  // exactly (default 1, floored at 1 if something invalid comes through).
  const sessions = Math.max(parseInt(session_count) || 1, 1);
  price *= sessions;

  return Math.round(price * 100) / 100;
}

const ICONS = {
  "Physiotherapy Session":    "🏃",
  "Nursing Care":             "👩‍⚕️",
  "Lab Sample Collection":    "🧪",
  "Post-Surgery Care Visit":  "🩹",
  "Pure Tone Audiometry":     "👂",
  "Impedance Audiometry":     "👂",
  "Medicines Delivery":       "💊",
};

function getIcon(name) {
  for (const [k,v] of Object.entries(ICONS)) {
    if (name.includes(k)) return v;
  }
  return "🏠";
}

function serviceBucket(svc) {
  const cat = String(svc.category || "").toLowerCase();
  const name = String(svc.name || "").toLowerCase();
  const blob = `${cat} ${name}`;
  if (isMedicineService(svc) || cat === "medicine" || cat === "pharmacy"
      || /medicines?\s+delivery|pharmacy/.test(blob)) {
    return "medicines";
  }
  if (cat === "lab" || cat === "diagnostics" || cat === "audiometry"
      || /(lab|diagnos|ecg|x-?ray|sample|audiometr|blood|urine|health check)/.test(blob)) {
    return "diagnostics";
  }
  // Production names include "Attendar Care" and "Companion"; match those
  // spellings so #nursing-care shows attendant and companion services too.
  if (["nursing", "post-surgery-care", "attendant", "geriatric", "companion"].includes(cat)
      || /(nurs|attend(?:a|e)r|companion|geriatric|palliative|post-?surg|elder)/.test(blob)) {
    return "nursing-care";
  }
  return "other";
}

function serviceDisplayName(name) {
  const raw = String(name || "");
  if (/^companion$/i.test(raw.trim())) return "Companion Care";
  return raw.replace(/^Attendar\b/i, "Attendant");
}

const NURSING_FALLBACKS = [
  {
    id: "fallback-nursing-care",
    name: "Nursing Care 8 hrs shift",
    description: "Professional nursing care at home, including post-operative recovery support, medication administration and management as prescribed, wound care, vitals monitoring, and specialised nursing support for patients requiring critical care, based on their clinical needs and the level of care that can be safely provided at home.",
    base_price: 2500,
    price_unit: "per_shift",
    weekend_multiplier: 1,
    night_extra: 0,
    category: "nursing",
    fallback: true,
    match: /nurs/,
  },
  {
    id: "fallback-geriatric-care",
    name: "Geriatric or Palliative Care",
    description: "24-hour care provided by experienced and empathetic nursing staff, supported by periodic doctor consultations and physiotherapy visits, CCTV-enabled activity monitoring, and regular health assessments in association with diagnostic laboratories.",
    base_price: 3000,
    price_unit: "per_shift",
    weekend_multiplier: 1,
    night_extra: 0,
    category: "geriatric",
    fallback: true,
    match: /geriatric|palliative/,
  },
  {
    id: "fallback-attendant-care",
    name: "Attendant Care",
    description: "Assistance with activities of daily living, including toileting and restroom support, bed bathing, mobility and walking assistance, dressing, and diaper changing, while maintaining the patient's comfort, dignity, and personal hygiene.",
    base_price: 1500,
    price_unit: "per_shift",
    weekend_multiplier: 1,
    night_extra: 0,
    category: "attendant",
    fallback: true,
    match: /attend(?:a|e)r/,
  },
  {
    id: "fallback-companion-care",
    name: "Companion Care",
    description: "Companionship shifts offering meaningful interaction, emotional support and a friendly presence to help reduce loneliness and support the emotional well-being of ageing parents.",
    base_price: 1000,
    price_unit: "per_shift",
    weekend_multiplier: 1,
    night_extra: 0,
    category: "companion",
    fallback: true,
    match: /companion/,
  },
];

function withNursingFallbacks(list) {
  const blob = list.map((svc) => String(svc.name || "").toLowerCase()).join(" | ");
  const extras = NURSING_FALLBACKS.filter((svc) => !svc.match.test(blob)).map(({ match, ...svc }) => svc);
  return extras.length ? [...list, ...extras] : list;
}

function ServiceCard({ svc, selected, onSelect }) {
  const { t } = useTranslation();
  const isMed = isMedicineService(svc);
  const unit = isMed ? t("homeHealthcarePage.card.deliveryCharge","delivery charge") : ({
    per_visit:"/ visit", per_hour:"/ hour", per_shift:"/ shift"
  }[svc.price_unit] || "");
  return (
    <div className={`svc-card${selected?" selected":""}`} onClick={()=>onSelect(svc)}>
      <div style={{display:"flex",justifyContent:"space-between",
        alignItems:"flex-start",marginBottom:"10px"}}>
        <span style={{fontSize:"28px"}}>{getIcon(serviceDisplayName(svc.name))}</span>
        {selected && (
          <span style={{background:"var(--wc-green)",color:"#fff",fontSize:"11px",
            fontWeight:"700",padding:"3px 10px",borderRadius:"50px",
            fontFamily:"'Inter',sans-serif"}}>{t("homeHealthcarePage.card.selected")}</span>
        )}
      </div>
      <h3 style={{fontSize:"15px",fontWeight:"700",color:"var(--wc-navy)",
        margin:"0 0 6px",lineHeight:"1.3"}}>{serviceDisplayName(svc.name)}</h3>
      <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",
        color:"var(--wc-muted)",margin:"0 0 12px",lineHeight:"1.6"}}>
        {svc.description}
      </p>
      <div style={{display:"flex",justifyContent:"space-between",
        alignItems:"center",paddingTop:"10px",borderTop:"1px solid #f1f5f9"}}>
        <span style={{fontFamily:"'Manrope',sans-serif",fontSize:"20px",
          fontWeight:"700",color:"var(--wc-green)"}}>
          {isMed && !parseFloat(svc.base_price) ? t("homeHealthcarePage.card.free","Free") : `₹${parseFloat(svc.base_price).toLocaleString("en-IN")}`}
        </span>
        <span style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",
          color:"#6b7688"}}>{unit}</span>
      </div>
      {(svc.weekend_multiplier > 1 || svc.night_extra > 0) && (
        <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",
          color:"#d97706",marginTop:"6px",marginBottom:0}}>
          {svc.weekend_multiplier > 1 && t("homeHealthcarePage.card.weekendSurcharge",{pct:((svc.weekend_multiplier-1)*100).toFixed(0)})}
          {svc.night_extra > 0 && t("homeHealthcarePage.card.nightSurcharge",{amount:svc.night_extra})}
        </p>
      )}
      {/* The whole card was already clickable (onClick={()=>onSelect(svc)}
          above), but nothing on it looked interactive — no button, no
          link styling, no cursor affordance beyond a CSS hover — so
          visitors had no way to tell they could click it to book. This
          button is purely a visible call-to-action; clicking it bubbles
          up to the same card onClick, so behaviour is unchanged. */}
      <button
        onClick={(e)=>{ e.stopPropagation(); onSelect(svc); }}
        style={{width:"100%",marginTop:"12px",background:selected?"var(--wc-green)":"var(--wc-sage)",
          color:selected?"#fff":"var(--wc-green)",border:`1.5px solid ${selected?"var(--wc-green)":"#86efac"}`,
          borderRadius:"8px",padding:"9px",fontFamily:"'Inter',sans-serif",
          fontWeight:"700",fontSize:"12.5px",cursor:"pointer",transition:"all .2s"}}>
        {selected ? t("homeHealthcarePage.card.selected") : t("homeHealthcarePage.card.bookNow","Book Now →")}
      </button>
    </div>
  );
}

function BookingModal({ svc, onClose, onBooked }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [form, setForm] = useState({
    patient_name:   user?.name  || "",
    patient_mobile: user?.mobile|| "",
    patient_email:  user?.email || "",
    booking_date:   "",
    time_slot:      TIME_SLOTS[0],
    duration_hours: "",
    session_count:  1,
    visit_address:  "",
    visit_city:     "Chennai",
    notes:          "",
  });
  const [loading, setLoading] = useState(false);
  const [err,     setErr]     = useState("");
  // DPDP Act (Nov 2026): the full Privacy Policy must be read and accepted
  // (pop-up) before a booking is submitted.
  const { ask, policyModal } = usePolicyConsent();
  // The 4 time-slot options are broad 4-hour windows that already cover
  // the full 24 hours between them, so there's technically always a
  // window to pick — but a patient who needs, say, exactly 9:30 AM had
  // no way to say that beyond just picking "Morning" and hoping. This
  // optional exact-time field lets them note a preference; kept out of
  // `form` (and merged into `notes` at submit time below) so the
  // request payload shape sent to the backend is unchanged.
  const [preferredTime, setPreferredTime] = useState("");

  // Min date = tomorrow
  const minDate = new Date();
  minDate.setDate(minDate.getDate()+1);
  const minStr = new Date(minDate.getTime() - minDate.getTimezoneOffset()*60000).toISOString().split("T")[0];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setErr("");
    // Aug 2026 (client request): booking no longer requires login — a
    // guest can book and only needs to log in at payment time (see the
    // LoginRequiredModal gating the Pay buttons further down this file).
    if (!form.booking_date) { setErr(t("homeHealthcarePage.modal.errors.selectDate")); return; }
    if (!form.visit_address.trim()) { setErr(t("homeHealthcarePage.modal.errors.addressRequired")); return; }
    if (!form.patient_name.trim()) { setErr(t("homeHealthcarePage.modal.errors.nameRequired")); return; }
    if (!form.patient_mobile.trim()) { setErr(t("homeHealthcarePage.modal.errors.mobileRequired")); return; }

    ask(send);
  };

  const send = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("wc4a_token");
      const res   = await fetch(`${API}/home-healthcare/bookings`, {
        method:"POST",
        headers:{"Content-Type":"application/json",
          ...(token ? {Authorization:`Bearer ${token}`} : {})},
        body: JSON.stringify({
          service_id:     svc.id,
          ...form,
          notes: [
            preferredTime ? `Preferred time: ${preferredTime}` : "",
            form.notes,
            policyAcceptedLine(),
          ].filter(Boolean).join(" · "),
          duration_hours: form.duration_hours
            ? parseInt(form.duration_hours) : null,
          session_count:  Math.max(parseInt(form.session_count) || 1, 1),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.detail||t("homeHealthcarePage.modal.errors.bookingFailed"));
      onBooked(json);
    } catch(ex) { setErr(ex.message); }
    finally { setLoading(false); }
  };

  const set = (k,v) => setForm(p=>({...p,[k]:v}));
  const isHourly = svc.price_unit === "per_hour";

  return (
    <div className="modal-bg" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="modal-box">
        {/* Header */}
        <div style={{background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",
          padding:"16px 20px",display:"flex",justifyContent:"space-between",
          alignItems:"center",position:"sticky",top:0,zIndex:1}}>
          <div>
            <h3 style={{color:"#fff",fontSize:"17px",fontWeight:"700",margin:0}}>
              {t("homeHealthcarePage.modal.title")}
            </h3>
            <p style={{fontFamily:"'Inter',sans-serif",color:"rgba(255,255,255,.78)",
              fontSize:"12px",margin:0}}>{serviceDisplayName(svc.name)}</p>
          </div>
          <button onClick={onClose} style={{background:"rgba(255,255,255,.15)",
            border:"none",color:"#fff",width:"34px",height:"34px",
            borderRadius:"8px",cursor:"pointer",fontSize:"20px",
            display:"flex",alignItems:"center",justifyContent:"center"}}>×</button>
        </div>

        <form onSubmit={handleSubmit} style={{padding:"18px 20px"}}>
          {/* Price summary — recalculates live as date/time/duration change,
              factoring in weekend and night surcharges (see estimatePrice
              above). This used to just show the flat base price. */}
          {(() => {
            const estimate = estimatePrice(svc, form);
            const isWeekend = form.booking_date &&
              [0,6].includes(new Date(form.booking_date + "T00:00:00").getDay());
            const isNight = (form.time_slot || "").toLowerCase().startsWith("night");
            const weekendMultiplier = parseFloat(svc.weekend_multiplier) || 1;
            const nightExtra = parseFloat(svc.night_extra) || 0;
            const surcharged = (isWeekend && weekendMultiplier > 1) || (isNight && nightExtra > 0) || Number(form.session_count) > 1;
            return (
              <div style={{background:"var(--wc-sage)",border:"1px solid #86efac",
                borderRadius:"10px",padding:"12px 14px",marginBottom:"16px"}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <span style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",
                    color:"#374151",fontWeight:"600"}}>
                    {surcharged ? t("homeHealthcarePage.modal.estimatedTotal") : t("homeHealthcarePage.modal.price")}
                  </span>
                  <span style={{fontFamily:"'Manrope',sans-serif",fontSize:"22px",
                    fontWeight:"700",color:"var(--wc-green)"}}>
                    ₹{estimate.toLocaleString("en-IN")}
                  </span>
                </div>
                {isHourly && !form.duration_hours && (
                  <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",
                    color:"#92400e",margin:"6px 0 0"}}>
                    {t("homeHealthcarePage.modal.hourlyNote")}
                  </p>
                )}
                {Number(form.session_count) > 1 && (
                  <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",
                    color:"#15803d",margin:"6px 0 0"}}>
                    {t("homeHealthcarePage.modal.perSessionBreakdown", {
                      perSession: estimatePrice(svc, {...form, session_count:1}).toLocaleString("en-IN"),
                      count: form.session_count,
                      total: estimate.toLocaleString("en-IN"),
                    })}
                  </p>
                )}
                {surcharged && (
                  <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",
                    color:"#15803d",margin:"6px 0 0"}}>
                    {t("homeHealthcarePage.modal.includesPrefix", {
                      items: [
                        isWeekend && weekendMultiplier>1 ? t("homeHealthcarePage.modal.includesWeekend",{pct:((weekendMultiplier-1)*100).toFixed(0)}) : "",
                        isNight && nightExtra>0 ? t("homeHealthcarePage.modal.includesNight",{amount:nightExtra}) : "",
                      ].filter(Boolean).join(t("homeHealthcarePage.modal.and")),
                    })}
                  </p>
                )}
              </div>
            );
          })()}

          <div className="form-grid">
            {/* Personal details */}
            <div className="form-full">
              <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",
                fontWeight:"700",color:"var(--wc-green)",letterSpacing:"1.5px",
                textTransform:"uppercase",borderBottom:"1px solid var(--wc-border)",
                paddingBottom:"6px",marginBottom:"12px"}}>
                {t("homeHealthcarePage.modal.contactDetails")}
              </p>
            </div>
            <div>
              <label className="book-lbl" htmlFor="public-homehealthcare-full-name">{t("homeHealthcarePage.modal.fullName")}</label>
              <input id="public-homehealthcare-full-name" value={form.patient_name}
                onChange={e=>set("patient_name",e.target.value)}
                className="book-inp" placeholder={t("homeHealthcarePage.modal.fullNamePlaceholder")}/>
            </div>
            <div>
              <label className="book-lbl" htmlFor="public-homehealthcare-mobile">{t("homeHealthcarePage.modal.mobile")}</label>
              <input id="public-homehealthcare-mobile" type="tel" value={form.patient_mobile}
                onChange={e=>set("patient_mobile",e.target.value)}
                className="book-inp" placeholder={t("homeHealthcarePage.modal.mobilePlaceholder")}/>
            </div>
            <div className="form-full">
              <label className="book-lbl" htmlFor="public-homehealthcare-email">{t("homeHealthcarePage.modal.email")}</label>
              <input id="public-homehealthcare-email" type="email" value={form.patient_email}
                onChange={e=>set("patient_email",e.target.value)}
                className="book-inp" placeholder={t("homeHealthcarePage.modal.emailPlaceholder")}/>
            </div>

            {/* Visit details */}
            <div className="form-full">
              <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",
                fontWeight:"700",color:"var(--wc-green)",letterSpacing:"1.5px",
                textTransform:"uppercase",borderBottom:"1px solid var(--wc-border)",
                paddingBottom:"6px",marginBottom:"12px",marginTop:"4px"}}>
                {t("homeHealthcarePage.modal.visitDetails")}
              </p>
            </div>
            <div>
              <label className="book-lbl" htmlFor="public-homehealthcare-date">{t("homeHealthcarePage.modal.date")}</label>
              <input id="public-homehealthcare-date" type="date" min={minStr} value={form.booking_date}
                onChange={e=>set("booking_date",e.target.value)}
                className="book-inp"/>
            </div>
            <div>
              <label className="book-lbl" htmlFor="public-homehealthcare-time-slot">{t("homeHealthcarePage.modal.timeSlot")}</label>
              <select id="public-homehealthcare-time-slot" value={form.time_slot}
                onChange={e=>set("time_slot",e.target.value)}
                className="book-inp">
                {TIME_SLOTS.map(t=><option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="book-lbl" htmlFor="public-homehealthcare-preferred-time">
                {t("homeHealthcarePage.modal.preferredTime","Preferred exact time (optional)")}
              </label>
              <input id="public-homehealthcare-preferred-time" type="time"
                value={preferredTime} onChange={e=>setPreferredTime(e.target.value)}
                className="book-inp"/>
              <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",
                color:"#6b7688",marginTop:"4px"}}>
                {t("homeHealthcarePage.modal.preferredTimeNote","Don't see your exact time above? Pick the closest window, then note your preferred time here — we'll try to match it.")}
              </p>
            </div>
            {isHourly && (
              <div>
                <label className="book-lbl" htmlFor="public-homehealthcare-duration-hours">{t("homeHealthcarePage.modal.duration")}</label>
                <input id="public-homehealthcare-duration-hours" type="number" onWheel={e=>e.currentTarget.blur()} value={form.duration_hours}
                  onChange={e=>set("duration_hours",e.target.value)}
                  className="book-inp" placeholder={t("homeHealthcarePage.modal.durationPlaceholder")} min="1" max="24"/>
              </div>
            )}
            <div>
              <label className="book-lbl" htmlFor="public-homehealthcare-sessions">{t("homeHealthcarePage.modal.sessions")}</label>
              <input id="public-homehealthcare-sessions" type="number" onWheel={e=>e.currentTarget.blur()} value={form.session_count}
                onChange={e=>set("session_count", e.target.value.replace(/[^0-9]/g,""))}
                className="book-inp" placeholder="1" min="1" max="52"/>
              <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",
                color:"#6b7688",marginTop:"4px"}}>
                {t("homeHealthcarePage.modal.sessionsNote")}
              </p>
            </div>
            <div className="form-full">
              <label className="book-lbl" htmlFor="public-homehealthcare-visit-address">{t("homeHealthcarePage.modal.visitAddress")}</label>
              <textarea id="public-homehealthcare-visit-address" value={form.visit_address}
                onChange={e=>set("visit_address",e.target.value)}
                className="book-inp" rows={2} style={{resize:"vertical"}}
                placeholder={t("homeHealthcarePage.modal.visitAddressPlaceholder")}/>
            </div>
            <div>
              <label className="book-lbl" htmlFor="public-homehealthcare-city">{t("homeHealthcarePage.modal.city")}</label>
              <input id="public-homehealthcare-city" value={form.visit_city}
                onChange={e=>set("visit_city",e.target.value)}
                className="book-inp" placeholder={t("homeHealthcarePage.modal.cityPlaceholder")}/>
            </div>
            <div>
              <label className="book-lbl" htmlFor="public-homehealthcare-special-notes">{t("homeHealthcarePage.modal.specialNotes")}</label>
              <input id="public-homehealthcare-special-notes" value={form.notes}
                onChange={e=>set("notes",e.target.value)}
                className="book-inp" placeholder={t("homeHealthcarePage.modal.specialNotesPlaceholder")}/>
            </div>
          </div>

          <DataNotice />
          {policyModal}

          {err && (
            <p style={{fontFamily:"'Inter',sans-serif",color:"#ef4444",
              fontSize:"13px",margin:"10px 0 0"}}>⚠ {err}</p>
          )}

          <button type="submit" disabled={loading} className="book-btn"
            style={{marginTop:"16px"}}>
            {loading ? (
              <span style={{display:"inline-flex",alignItems:"center",
                gap:"8px",justifyContent:"center"}}>
                <span style={{width:"15px",height:"15px",
                  border:"2px solid rgba(255,255,255,.4)",
                  borderTop:"2px solid #fff",borderRadius:"50%",
                  animation:"spin .75s linear infinite",display:"inline-block"}}/>
                {t("homeHealthcarePage.modal.booking")}
              </span>
            ) : t("homeHealthcarePage.modal.confirmBooking")}
          </button>

          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",
            color:"#6b7688",textAlign:"center",marginTop:"8px"}}>
            {t("homeHealthcarePage.modal.footerNote")}
          </p>
        </form>
      </div>
    </div>
  );
}

function SuccessModal({ result, onClose, medicine = false }) {
  const { t } = useTranslation();
  const { isLoggedIn } = useAuth();
  const navigate = useNavigate();
  const [paymentSettings, setPaymentSettings] = useState(null);
  // false | "paid" | "pending_verification"
  const [paid, setPaid] = useState(["paid","pending_verification"].includes(result.payment_status) ? result.payment_status : false);
  const [payingRazorpay, setPayingRazorpay] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API}/payment-settings`);
        setPaymentSettings(await res.json());
      } catch { setPaymentSettings({ manual_upi_enabled: false }); }
    })();
  }, []);

  const payViaRazorpay = async () => {
    if (payingRazorpay) return;
    setPayingRazorpay(true);
    const loaded = await loadRazorpayScript();
    if (!loaded) { alert("Couldn't load payment gateway. Check your internet."); setPayingRazorpay(false); return; }
    try {
      const token = localStorage.getItem("wc4a_token");
      const res = await fetch(`${API}/home-healthcare/bookings/${result.booking_id}/create-order`, {
        method: "POST", headers: { Authorization: `Bearer ${token}` },
      });
      const order = await res.json();
      if (!res.ok) { alert(typeof order.detail === "string" ? order.detail : "Couldn't start payment. Please try again."); setPayingRazorpay(false); return; }

      openRazorpayCheckout({
        order,
        description: medicine ? "Medicines Delivery Charge" : "Home Healthcare Booking",
        onSuccess: async (response) => {
          const vRes = await fetch(`${API}/home-healthcare/bookings/verify`, {
            method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }),
          });
          if (vRes.ok) setPaid(true);
          else alert("Payment received but verification failed. Contact support.");
          setPayingRazorpay(false);
        },
        onDismiss: () => setPayingRazorpay(false),
        onFailed: (response) => {
          setPayingRazorpay(false);
          alert(razorpayFailureMessage(response));
        },
      });
    } catch { alert("Couldn't start payment. Please try again."); setPayingRazorpay(false); }
  };

  return (
    <div className="modal-bg">
      <div className="modal-box" style={{padding:"36px 28px",textAlign:"center",
        borderRadius:"20px"}}>
        <div style={{fontSize:"52px",marginBottom:"16px"}}>✅</div>
        <h2 style={{fontSize:"24px",fontWeight:"700",color:"var(--wc-navy)",
          marginBottom:"10px"}}>
          {medicine ? t("homeHealthcarePage.success.medTitle") : t("homeHealthcarePage.success.title")}
        </h2>
        <p style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",
          color:"var(--wc-muted)",marginBottom:"20px",lineHeight:"1.7"}}>
          {medicine ? t("homeHealthcarePage.success.medDesc") : (<>
          {t("homeHealthcarePage.success.bookedDesc",{service:result.service})}<br/>
          {t("homeHealthcarePage.success.callConfirm")}
          </>)}
        </p>
        <div style={{background:"var(--wc-sage)",border:"1px solid #86efac",
          borderRadius:"12px",padding:"16px",marginBottom:"22px",
          textAlign:"left"}}>
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",
            fontWeight:"700",color:"#15803d",marginBottom:"8px"}}>
            {t("homeHealthcarePage.success.bookingDetails")}
          </p>
          {[[t("homeHealthcarePage.success.service"),result.service],
            ...(result.session_count > 1
              ? [[t("homeHealthcarePage.success.sessions"), `${result.session_count} × ₹${result.price_per_session?.toLocaleString("en-IN")}`]]
              : []),
            [medicine ? t("homeHealthcarePage.success.medCharge") : t("homeHealthcarePage.success.estimatedPrice"),`₹${result.price?.toLocaleString("en-IN")}`],
            [t("homeHealthcarePage.success.bookingId"),result.booking_id?.slice(-8).toUpperCase()],
          ].map(([l,v])=>(
            <div key={l} style={{display:"flex",gap:"12px",marginBottom:"5px"}}>
              <span style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",
                color:"var(--wc-muted)",minWidth:"100px"}}>{l}</span>
              <span style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",
                fontWeight:"600",color:"var(--wc-navy)"}}>{v}</span>
            </div>
          ))}
        </div>

        {/* Payment — Home Healthcare previously had no online payment
            path at all (booking just sat "pending" until admin called
            to arrange payment manually). Razorpay is the primary
            gateway; manual UPI is the temporary fallback shown instead
            while GST registration is pending (admin toggle).
            Aug 2026 (client request): booking itself no longer needs
            login, but paying does — a guest sees a "Login to Pay"
            button here instead of the real payment method. */}
        {!paid && paymentSettings && (
          <div style={{marginBottom:"22px",textAlign:"left"}}>
            {!isLoggedIn ? (
              <button onClick={() => setShowLoginModal(true)}
                style={{width:"100%",padding:"13px",borderRadius:"10px",border:"none",
                  cursor:"pointer",
                  background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",color:"#fff",
                  fontFamily:"'Inter',sans-serif",fontWeight:700,fontSize:"14px"}}>
                Login to Pay ₹{result.price?.toLocaleString("en-IN")}
              </button>
            ) : paymentSettings.manual_upi_enabled ? (
              <ManualUpiPayment
                submitEndpoint={`/home-healthcare/bookings/${result.booking_id}/submit-payment-proof`}
                token={localStorage.getItem("wc4a_token")}
                amount={result.price}
                onSubmitted={() => setPaid("pending_verification")}
              />
            ) : (
              <button onClick={payViaRazorpay} disabled={payingRazorpay}
                style={{width:"100%",padding:"13px",borderRadius:"10px",border:"none",
                  cursor:payingRazorpay?"wait":"pointer",
                  background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",color:"#fff",
                  fontFamily:"'Inter',sans-serif",fontWeight:700,fontSize:"14px"}}>
                {payingRazorpay ? "Opening payment…" : `Pay ₹${result.price?.toLocaleString("en-IN")} via Razorpay`}
              </button>
            )}
          </div>
        )}
        {paid && (
          <div style={{background:"var(--wc-sage)",border:"1px solid #86efac",borderRadius:"10px",
            padding:"12px",marginBottom:"22px",fontFamily:"'Inter',sans-serif",
            fontSize:"13px",fontWeight:700,color:"#15803d"}}>
            {paid === "pending_verification"
              ? "⏳ Payment reference received. We'll verify it shortly."
              : "✅ Payment received. Our team will confirm your booking."}
          </div>
        )}

        <div style={{display:"flex",gap:"10px",justifyContent:"center",
          flexWrap:"wrap"}}>
          <Link to="/patient/dashboard"
            style={{padding:"12px 22px",borderRadius:"9px",
              background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",
              color:"#fff",fontFamily:"'Inter',sans-serif",
              fontWeight:"600",fontSize:"14px"}}>
            {t("homeHealthcarePage.success.goToDashboard")}
          </Link>
          <button onClick={onClose}
            style={{padding:"12px 22px",borderRadius:"9px",
              background:"var(--wc-warm-white)",border:"1px solid var(--wc-border)",
              color:"var(--wc-muted)",fontFamily:"'Inter',sans-serif",
              fontWeight:"600",fontSize:"14px",cursor:"pointer"}}>
            {t("homeHealthcarePage.success.bookAnother")}
          </button>
        </div>
      </div>
      <LoginRequiredModal
        show={showLoginModal}
        onLogin={() => navigate(`/login?redirect=${encodeURIComponent(`/home-healthcare?booking=${result.booking_id}`)}`)}
        onCancel={() => setShowLoginModal(false)}
      />
    </div>
  );
}

// Module-level (not inline in JSX) for the same reason Home.jsx's
// HOME_JSONLD is — a stable object reference across re-renders, since
// this page has its own modal/form state that re-renders frequently
// (see SEO.jsx's header comment on why a fresh object literal per
// render used to reset scroll position on interaction).
const HOME_HEALTHCARE_JSONLD = [
  breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Home Healthcare", path: "/home-healthcare" }]),
  {
    "@type": "Service",
    "serviceType": "Home Healthcare",
    "name": "Home Healthcare Services",
    "description": "Professional nursing care, attendant care, physiotherapy at home, and post-surgical care delivered at your doorstep in Chennai.",
    "url": "https://www.wecare4all.in/home-healthcare",
    "provider": {
      "@type": "MedicalBusiness",
      "name": "We Care 4 'all'",
      "url": "https://www.wecare4all.in/",
    },
    "areaServed": "Chennai, Tamil Nadu, India",
    "hasOfferCatalog": {
      "@type": "OfferCatalog",
      "name": "Home Healthcare Services",
      "itemListElement": [
        "Nursing Care", "Attendant Care", "Physiotherapy at Home",
        "Post-Surgical Care", "Sample Collection",
      ].map(name => ({ "@type": "Offer", "itemOffered": { "@type": "Service", "name": name } })),
    },
  },
];

const HOME_HEALTHCARE_GUIDE = [
  {
    title: "Diagnostics at home",
    text: "Home blood sample collection, ECG, X-ray and other diagnostic tests can be arranged at your doorstep, so routine checks can be completed without travelling to a lab.",
    link: { to: "/home-healthcare#diagnostics", label: "View home diagnostics" },
  },
  {
    title: "Recovery after surgery",
    text: "Post-surgical care at home covers wound care and recovery monitoring. You can pair it with rehabilitation sessions from a physiotherapist.",
    link: { to: "/physiotherapists", label: "Find a physiotherapist" },
  },
  {
    title: "Ongoing care for elders",
    text: "For an elderly or dependent family member who needs continuous support, Care+ offers an assessed, longer-term arrangement at home.",
    link: { to: "/care-plus", label: "Learn about Care+" },
  },
];

export default function HomeHealthcarePage() {
  const { t } = useTranslation();
  const [services,  setServices]  = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [selected,  setSelected]  = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [result,    setResult]    = useState(null);
  // Shown only when a doctor/hospital account tries to *select* a
  // service — browsing the page itself is fine for any account type
  // now that this page is public (see the note below).
  const [showRoleBlock, setShowRoleBlock] = useState(false);

  // Public page (Aug 2026 client decision): this used to redirect any
  // anonymous visitor straight to /login before they could see anything
  // — a real blocker for the "Care+" positioning work, since a
  // first-time visitor (e.g. an NRI family researching options) would
  // never get past the login wall to read what the service even is.
  // Now: hero, overview and the service list below are open to
  // everyone. Only the actual booking action stays gated — enforced at
  // submit time inside BookingModal.handleSubmit, which already checks
  // isLoggedIn and redirects to /login?redirect=/home-healthcare (that
  // logic needed no changes, it was already correct). Doctor/hospital
  // accounts can browse too now, same as anonymous visitors — they're
  // only stopped if they try to actually select a service to book (see
  // handleSelect below), since this service is patient-facing and
  // booking it under a doctor/hospital account doesn't make sense.
  const { role } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const sectionFilter = location.hash === "#nursing-care" ? "nursing-care"
    : location.hash === "#diagnostics" ? "diagnostics"
    : location.hash === "#medicines" ? "medicines" : null;
  const isHospitalIntent = role === "patient" &&
    (typeof window !== "undefined" && localStorage.getItem("wc4a_login_portal") === "hospital");
  const isBlocked = role === "doctor" || role === "hospital";

  useEffect(() => {
    if (!location.hash) window.scrollTo(0,0);
    fetchServices();
    // Fetch once on mount; hash scrolling is handled separately below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!location.hash) return undefined;
    return scrollToHashWhenReady(location.hash);
  }, [location.hash, loading, services.length]);

  // Resume the payment step after a guest logs in mid-payment (see
  // LoginRequiredModal inside SuccessModal, which sends them to
  // /login?redirect=/home-healthcare?booking=<id>). GET /bookings/{id}
  // also claims the booking onto their account the moment they're
  // logged in and this fires.
  useEffect(() => {
    const bookingId = searchParams.get("booking");
    if (!bookingId) return;
    (async () => {
      try {
        const token = localStorage.getItem("wc4a_token");
        const res = await fetch(`${API}/home-healthcare/bookings/${bookingId}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) return;
        const b = await res.json();
        const svcInfo = b.home_healthcare_services || {};
        setResult({
          booking_id: b.id,
          service: svcInfo.name || "Home Healthcare",
          price: b.calculated_price,
          session_count: b.session_count || 1,
          price_per_session: b.calculated_price / (b.session_count || 1),
          payment_status: b.payment_status,
          isMedicine: !!b.is_medicine || isMedicineService(svcInfo),
        });
      } catch { /* silently ignore — worst case they just re-book */ }
    })();
  }, [searchParams]);

  const fetchServices = async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const res  = await fetchWithRetry(`${API}/home-healthcare/services`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setServices(withNursingFallbacks((json.services || []).filter((svc) => {
        const category = String(svc.category || "").toLowerCase();
        const name = String(svc.name || "").toLowerCase();
        return category !== "physiotherapy" && !name.includes("physio");
      })));
    } catch {
      setServices(withNursingFallbacks([]));
      setLoadError(true);
    }
    finally { setLoading(false); }
  };

  const handleSelect = (svc) => {
    if (isBlocked) { setShowRoleBlock(true); return; }
    if (isHospitalIntent) { navigate("/partner-with-us"); return; }
    if (svc.fallback) { navigate("/contact"); return; }
    setSelected(svc);
    setShowModal(true);
  };

  return (
    <div className="hh">
      <style>{G}</style>
      <SEO title="Home Health Care & Nursing in Chennai" path="/home-healthcare"
        description="Book home health care and home care services in Chennai: nursing care, attendant care (attendar care), physiotherapy at doorstep and post surgical care with verified professionals."
        keywords={PAGE_KEYWORDS.homeHealthcare}
        jsonLd={HOME_HEALTHCARE_JSONLD} />

      {/* Hero */}
      <section style={{background:"linear-gradient(135deg,var(--wc-navy-deepest),var(--wc-navy) 60%,var(--wc-navy-deep))",
        paddingTop:"40px",position:"relative",overflow:"hidden"}}>
        <div style={{position:"absolute",inset:0,
          backgroundImage:"radial-gradient(rgba(255,255,255,.03) 1px,transparent 1px)",
          backgroundSize:"36px 36px",pointerEvents:"none"}}/>
        <div style={{maxWidth:"1100px",margin:"0 auto",padding:"32px 20px 64px"}}>
          {/* Breadcrumb */}
          <div style={{display:"flex",gap:"6px",alignItems:"center",
            marginBottom:"16px",flexWrap:"wrap"}}>
            <Link to="/" style={{color:"rgba(255,255,255,.5)",fontSize:"12px",
              fontFamily:"'Inter',sans-serif"}}>{t("homeHealthcarePage.hero.breadcrumbHome")}</Link>
            <span style={{color:"rgba(255,255,255,.25)"}}>/</span>
            <span style={{color:"var(--wc-green-pale)",fontSize:"12px",
              fontFamily:"'Inter',sans-serif"}}>{t("homeHealthcarePage.hero.breadcrumbCurrent")}</span>
          </div>

          {/* CARE+ badge removed (client request, Aug 2026) — Home
              Healthcare and Care+ are now two separate pages/services
              (see the top-of-file note on the split), so labeling this
              page's hero as "CARE+" was leftover from before the split
              and no longer accurate. */}

          <h1 style={{fontFamily:"'Manrope',sans-serif",
            fontSize:"clamp(28px,5vw,52px)",fontWeight:"700",
            color:"#fff",lineHeight:"1.1",marginBottom:"12px"}}>
            {t("homeHealthcarePage.hero.title")}{" "}
            <span style={{color:"var(--wc-green-lighter)"}}>{t("homeHealthcarePage.hero.titleHighlight")}</span>
          </h1>
          <p style={{fontFamily:"'Inter',sans-serif",
            fontSize:"clamp(14px,2vw,16px)",
            color:"rgba(255,255,255,.65)",maxWidth:"480px",
            fontWeight:"300",marginBottom:"24px",lineHeight:"1.75"}}>
            {t("homeHealthcarePage.hero.subtitle")}
          </p>

          {/* Trust badges */}
          <div style={{display:"flex",gap:"10px",flexWrap:"wrap"}}>
            {t("homeHealthcarePage.hero.badges",{returnObjects:true}).map(b=>(
              <span key={b} style={{background:"rgba(255,255,255,.10)",
                border:"1px solid rgba(255,255,255,.18)",
                color:"rgba(255,255,255,.82)",fontFamily:"'Inter',sans-serif",
                fontSize:"12px",fontWeight:"500",
                padding:"6px 12px",borderRadius:"50px"}}>
                {b}
              </span>
            ))}
          </div>

          <div className="hh-hero-cards">
            {t("homeHealthcarePage.hero.highlights",{returnObjects:true}).map((card) => (
              <button key={card.id} type="button" className="hh-hero-card"
                onClick={() => {
                  if (card.id === "physiotherapy") {
                    navigate("/physiotherapists");
                    return;
                  }
                  if (location.hash === `#${card.id}`) {
                    scrollToHashWhenReady(`#${card.id}`);
                    return;
                  }
                  navigate(`/home-healthcare#${card.id}`);
                }}>
                <div style={{fontSize:"22px",marginBottom:"8px"}}>{card.icon}</div>
                <div style={{fontSize:"15px",fontWeight:"700",marginBottom:"4px"}}>{card.title}</div>
                <div style={{fontSize:"12.5px",lineHeight:"1.55",color:"rgba(255,255,255,.72)"}}>{card.desc}</div>
              </button>
            ))}
          </div>
        </div>
        <svg viewBox="0 0 1440 50" xmlns="http://www.w3.org/2000/svg"
          style={{display:"block",width:"100%",marginBottom:"-2px"}}>
          <path d="M0,34 C360,65 1080,8 1440,34 L1440,50 L0,50 Z" fill="#f0f6fc"/>
        </svg>
      </section>

      {/* Overview — detailed breakdown of what Home Healthcare covers.
          Kept as its own section rather than stuffed into the hero
          subtitle: that subtitle box is maxWidth:480px, built for a
          short 2-line tagline, and this is a full paragraph plus a
          9-item service breakdown that would badly overflow it. */}
      <section style={{padding:"48px 0 12px",background:"#f0f6fc"}}>
        <div style={{maxWidth:"1100px",margin:"0 auto",padding:"0 16px"}}>
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"15px",lineHeight:"1.85",
            color:"#475569",maxWidth:"860px",margin:"0 auto 32px",textAlign:"center"}}>
            {t("homeHealthcarePage.overview.intro")}
          </p>

          <p style={{textAlign:"center",margin:"-12px 0 28px"}}>
            <Link to="/physiotherapists" style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",
              fontWeight:"700",color:"var(--wc-teal)"}}>
              {t("homeHealthcarePage.overview.physioLink")}
            </Link>
          </p>

          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(220px,100%),1fr))",
            gap:"16px",marginBottom:"12px"}}>
            {t("homeHealthcarePage.overview.otherItems",{returnObjects:true}).map((it,i)=>(
              <div key={i} style={{background:"#fff",border:"1px solid var(--wc-border)",borderRadius:"14px",
                padding:"20px",boxShadow:"0 2px 10px rgba(18,59,74,.05)"}}>
                <div style={{fontSize:"22px",marginBottom:"8px"}}>{it.icon}</div>
                <div style={{fontFamily:"'Inter',sans-serif",fontSize:"14.5px",fontWeight:"700",
                  color:"var(--wc-navy)",marginBottom:"6px"}}>{it.title}</div>
                <div style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",lineHeight:"1.65",
                  color:"var(--wc-muted)"}}>{it.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Services */}
      <section style={{padding:"36px 0 60px"}}>
        <div style={{maxWidth:"1100px",margin:"0 auto",padding:"0 16px"}}>
          <div style={{textAlign:"center",marginBottom:"28px"}}>
            <h2 style={{fontSize:"clamp(24px,4vw,38px)",fontWeight:"700",
              color:"var(--wc-navy)",marginBottom:"8px"}}>
              {t("homeHealthcarePage.availableServices")}
            </h2>
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"15px",
              color:"var(--wc-muted)",maxWidth:"520px",margin:"0 auto"}}>
              {t("homeHealthcarePage.clickToBook")} Instantly bookable services can be confirmed online within 2 hours.
              Services that need a clinical assessment are coordinated by phone with our care team.
            </p>
            {sectionFilter && (
              <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13.5px",
                color:"var(--wc-teal)",margin:"14px 0 0"}}>
                {sectionFilter === "nursing-care"
                  ? t("homeHealthcarePage.filteredNursing")
                  : sectionFilter === "medicines"
                  ? t("homeHealthcarePage.filteredMedicines", "Showing medicines delivery and pharmacy services.")
                  : t("homeHealthcarePage.filteredDiagnostics")}
                {" "}
                <button type="button" onClick={() => navigate("/home-healthcare")}
                  style={{background:"none",border:"none",padding:0,cursor:"pointer",
                    fontFamily:"'Inter',sans-serif",fontSize:"13.5px",fontWeight:"700",
                    color:"var(--wc-green)",textDecoration:"underline"}}>
                  {t("homeHealthcarePage.showAllServices")}
                </button>
              </p>
            )}
          </div>

          {loading ? (
            <div style={{padding:"12px 0 40px"}}>
              <div id="nursing-care" className="hh-section" />
              <div id="diagnostics" className="hh-section" />
              <div id="medicines" className="hh-section" />
              <ListSkeleton count={6} height={160} />
              <p style={{fontFamily:"'Inter',sans-serif",color:"#6b7688",
                fontSize:"14px",textAlign:"center",marginTop:16}}>{t("homeHealthcarePage.loadingServices")}</p>
            </div>
          ) : loadError && services.length === 0 ? (
            <div style={{textAlign:"center",padding:"60px 20px"}}>
              <div id="nursing-care" className="hh-section" />
              <div id="diagnostics" className="hh-section" />
              <div id="medicines" className="hh-section" />
              <h3 style={{fontSize:"20px",fontWeight:"700",color:"var(--wc-navy)",marginBottom:"8px"}}>
                Couldn't load services
              </h3>
              <p style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",color:"var(--wc-muted)"}}>
                Please try again in a moment.
              </p>
            </div>
          ) : services.length === 0 ? (
            <div style={{textAlign:"center",padding:"60px 20px"}}>
              <div id="nursing-care" className="hh-section" />
              <div id="diagnostics" className="hh-section" />
              <div id="medicines" className="hh-section" />
              <div style={{fontSize:"44px",marginBottom:"14px"}}>🏠</div>
              <h3 style={{fontSize:"20px",fontWeight:"700",color:"var(--wc-navy)",
                marginBottom:"8px"}}>{t("homeHealthcarePage.comingSoonTitle")}</h3>
              <p style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",
                color:"var(--wc-muted)"}}>
                {t("homeHealthcarePage.comingSoonCall",{phone:"+91 90257 86467"})}
              </p>
            </div>
          ) : (
            (() => {
              const buckets = { "nursing-care": [], diagnostics: [], medicines: [], other: [] };
              for (const svc of services) buckets[serviceBucket(svc)].push(svc);
              const sections = [
                { id:"nursing-care", title:t("homeHealthcarePage.nursingCareSection"), items:buckets["nursing-care"] },
                { id:"diagnostics", title:t("homeHealthcarePage.diagnosticsSection"), items:buckets.diagnostics },
                { id:"medicines", title:t("homeHealthcarePage.medicinesSection", "Medicines Delivery / Pharmacy"), items:buckets.medicines },
                { id:"other-services", title:t("homeHealthcarePage.otherServicesSection"), items:buckets.other },
              ].filter((section) => {
                if (sectionFilter) return section.id === sectionFilter;
                return section.items.length > 0;
              });
              return (
                <>
                {!sectionFilter && buckets["nursing-care"].length === 0 && (
                  <div id="nursing-care" className="hh-section" />
                )}
                {!sectionFilter && buckets.diagnostics.length === 0 && (
                  <div id="diagnostics" className="hh-section" />
                )}
                {!sectionFilter && buckets.medicines.length === 0 && (
                  <div id="medicines" className="hh-section" />
                )}
                {sections.map((section) => (
                <div key={section.id} id={section.id}
                  className={`hh-section${sectionFilter === section.id ? " hh-highlight" : ""}`}
                  style={{marginBottom:"32px"}}>
                  <h3 style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",fontWeight:"700",
                    color:"var(--wc-green)",letterSpacing:"1.5px",textTransform:"uppercase",
                    borderBottom:"1px solid var(--wc-border)",paddingBottom:"8px",marginBottom:"16px"}}>
                    {section.title}
                  </h3>
                  {section.items.length === 0 ? (
                    <p style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",color:"var(--wc-muted)"}}>
                      {t("homeHealthcarePage.comingSoonCall",{phone:"+91 90257 86467"})}
                    </p>
                  ) : (
                    <div className="svc-grid">
                      {section.items.map(svc=>(
                        <ServiceCard key={svc.id} svc={svc}
                          selected={selected?.id===svc.id} onSelect={handleSelect}/>
                      ))}
                    </div>
                  )}
                </div>
                ))}
                </>
              );
            })()
          )}

          {/* How it works */}
          <div style={{marginTop:"48px",background:"#fff",
            border:"1px solid var(--wc-border)",borderRadius:"16px",padding:"28px 24px"}}>
            <h3 style={{fontSize:"22px",fontWeight:"700",color:"var(--wc-navy)",
              textAlign:"center",marginBottom:"24px"}}>
              {t("homeHealthcarePage.howItWorks")}
            </h3>
            <div style={{display:"grid",
              gridTemplateColumns:"repeat(auto-fit,minmax(min(200px,100%),1fr))",
              gap:"20px"}}>
              {["1️⃣","2️⃣","3️⃣","4️⃣"].map((icon,i)=>(
                <div key={icon} style={{textAlign:"center"}}>
                  <div style={{fontSize:"30px",marginBottom:"8px"}}>{icon}</div>
                  <h4 style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",
                    fontWeight:"700",color:"var(--wc-navy)",marginBottom:"4px"}}>{t("homeHealthcarePage.steps.titles",{returnObjects:true})[i]}</h4>
                  <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",
                    color:"var(--wc-muted)",margin:0}}>{t("homeHealthcarePage.steps.descs",{returnObjects:true})[i]}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Modals */}
      {showModal && selected && !result && (
        isMedicineService(selected) ? (
          <MedicineDeliveryModal
            svc={selected}
            timeSlots={TIME_SLOTS}
            onClose={()=>setShowModal(false)}
            onBooked={(r)=>{setResult(r);setShowModal(false);}}
          />
        ) : (
          <BookingModal
            svc={selected}
            onClose={()=>setShowModal(false)}
            onBooked={(r)=>{setResult(r);setShowModal(false);}}
          />
        )
      )}
      {result && (
        result.isMedicine && !(Number(result.price) > 0) ? (
          <MedicineSuccessModal
            result={result}
            onClose={()=>{setResult(null);setSelected(null);}}
          />
        ) : (
          <SuccessModal
            result={result}
            medicine={!!result.isMedicine}
            onClose={()=>{setResult(null);setSelected(null);}}
          />
        )
      )}
      {showRoleBlock && (
        <RoleModal show={true} role={role}
          onLogin={()=>navigate("/login")}
          onCancel={()=>setShowRoleBlock(false)}/>
      )}
      <section style={{padding:"0 16px 60px"}}>
        <div style={{maxWidth:"720px",margin:"0 auto"}}>
          <QuickEnquiryForm
            subject="Home Healthcare Assistance"
            heading="Need a home visit arranged?"
            sub="Book instantly from the catalog above, or send a quick request and our team will coordinate the visit by phone."
            cta="Request Home Healthcare Help"
          />
        </div>
      </section>
      <SeoGuide heading="Choosing the right home care services" items={HOME_HEALTHCARE_GUIDE} />
    </div>
  );
}
