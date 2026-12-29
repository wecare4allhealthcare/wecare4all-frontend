/**
 * Doctors.jsx — Fix 2
 * FIXES:
 * 1. Filter scrollbar — hidden native scrollbar, smooth scroll with fade indicators
 * 2. Filter bar sticky top fixed to 72px (navbar height)
 * 3. Mobile responsive — single column cards, full-width search, touch-friendly chips
 * 4. Booking modal — full-screen on mobile, scrollable
 * 5. Doctor grid — 1 col mobile, 2 col tablet, 3+ col desktop
 */
import { useEffect, useState, useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useTranslation } from "react-i18next";
import SEO, { breadcrumbJsonLd } from "../../components/SEO";
import { PAGE_KEYWORDS } from "../../constants/seoKeywords";
import { trackAppointmentBook } from "../../utils/analytics";
import { fetchWithRetry } from "../../utils/fetchRetry";
import ListSkeleton from "../../components/ListSkeleton";

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

const G = `
.dc{font-family:'Inter',sans-serif;color:#1e293b;overflow-x:hidden;background:#f0f6fc;}
.dc *{box-sizing:border-box;} .dc a{text-decoration:none;}
.dc h1,.dc h2,.dc h3{font-family:'Manrope',sans-serif;}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes pulse{0%,100%{opacity:1;transform:scale(1);}50%{opacity:.4;transform:scale(1.4);}}
.spin{width:36px;height:36px;border:3px solid var(--wc-border);border-top:3px solid var(--wc-green);border-radius:50%;animation:spin .8s linear infinite;margin:0 auto;}

/* Calendar day buttons — the inline "outline" style on each button is
   used to show which day is currently SELECTED, which meant keyboard
   focus had no visible indicator at all on any day that wasn't already
   selected (inline styles beat this class for outline, so this only
   fires when the button's own outline isn't set to "none"). Selection
   is already shown via background color + box-shadow, so this is safe
   to add without conflicting. */
.dc-daybtn:focus-visible{outline:2px solid var(--wc-teal) !important;outline-offset:2px;}

/* Doctor cards */
.doc-card{background:#fff;border:1px solid var(--wc-border);border-radius:16px;overflow:hidden;transition:all .28s;box-shadow:0 2px 10px rgba(18,59,74,.06);}
.doc-card:hover{transform:translateY(-4px);box-shadow:0 16px 36px rgba(18,59,74,.13);border-color:#86efac;}

/* Filter chips */
.filter-chip{
  padding:8px 16px;border-radius:50px;border:1.5px solid var(--wc-border);background:#fff;
  font-family:'Inter',sans-serif;font-size:13px;cursor:pointer;transition:all .2s;
  white-space:nowrap;flex-shrink:0;
}
.filter-chip:hover{border-color:var(--wc-green);color:var(--wc-green);}
.filter-chip.active{border-color:var(--wc-green);background:var(--wc-green);color:#fff;}

/* Hide native scrollbar on filter rows — cross-browser */
.filter-scroll{
  display:flex;gap:8px;overflow-x:auto;padding-bottom:4px;
  -ms-overflow-style:none;scrollbar-width:none;
}
.filter-scroll::-webkit-scrollbar{display:none;}

/* Slot buttons */
.slot-btn{padding:8px 12px;border-radius:8px;border:1.5px solid var(--wc-border);background:var(--wc-warm-white);
  font-family:'Inter',sans-serif;font-size:13px;font-weight:500;cursor:pointer;transition:all .2s;}
.slot-btn:hover:not(:disabled){border-color:var(--wc-green);background:var(--wc-sage);color:var(--wc-green);}
.slot-btn.sel{border-color:var(--wc-green);background:var(--wc-green);color:#fff;}
.slot-btn:disabled{opacity:.4;cursor:not-allowed;}

/* Form inputs */
.dc-inp{width:100%;border:1.5px solid var(--wc-border);border-radius:9px;padding:10px 14px;
  font-family:'Inter',sans-serif;font-size:14px;color:#1e293b;background:var(--wc-warm-white);
  outline:none;transition:all .2s;}
.dc-inp:focus{border-color:var(--wc-green);background:#fff;box-shadow:0 0 0 3px rgba(91,158,50,.09);}
.dc-lbl{display:block;font-size:12px;font-weight:600;color:#374151;margin-bottom:4px;}
.btn-book{width:100%;background:linear-gradient(135deg,var(--wc-green),var(--wc-green-dark));color:#fff;
  font-family:'Inter',sans-serif;font-weight:700;font-size:14px;padding:13px;
  border-radius:9px;border:none;cursor:pointer;transition:all .25s;
  box-shadow:0 4px 16px rgba(91,158,50,.35);}
.btn-book:hover{transform:translateY(-1px);}
.btn-book:disabled{opacity:.6;cursor:not-allowed;transform:none;}

/* Modal — full screen on mobile */
.modal-bg{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:2000;
  display:flex;align-items:flex-end;justify-content:center;padding:0;}
.modal-box{background:#fff;width:100%;max-width:540px;
  max-height:95vh;overflow-y:auto;border-radius:20px 20px 0 0;
  box-shadow:0 -8px 40px rgba(0,0,0,.25);}

/* Responsive grid */
@media(min-width:640px){
  .modal-bg{align-items:center;padding:16px;}
  .modal-box{border-radius:18px;max-height:90vh;}
}
@media(min-width:480px){
  .doc-grid{grid-template-columns:repeat(2,1fr)!important;}
}
@media(min-width:900px){
  .doc-grid{grid-template-columns:repeat(3,1fr)!important;}
}
@media(min-width:1100px){
  .doc-grid{grid-template-columns:repeat(auto-fill,minmax(min(280px,100%),1fr))!important;}
}
/* Mobile form grid — single column */
@media(max-width:480px){
  .form-grid{grid-template-columns:1fr!important;}
  .form-grid>div[style*="span 2"]{grid-column:span 1!important;}
}

.doc-guide{background:#fff;border-top:1px solid var(--wc-border);padding:44px 16px 52px;}
.doc-guide-in{max-width:1100px;margin:0 auto;display:grid;grid-template-columns:1fr;gap:18px;}
.doc-guide-card{background:#f8fbfe;border:1px solid var(--wc-border);border-radius:16px;padding:24px;}
.doc-guide-card h2{font-size:clamp(20px,2.4vw,24px);color:var(--wc-navy);margin:0 0 10px;line-height:1.3;}
.doc-guide-card p{font-size:14.5px;line-height:1.7;color:#475569;margin:0 0 16px;}
.doc-guide-links{display:flex;flex-wrap:wrap;gap:10px;}
.doc-guide-cta{display:inline-flex;align-items:center;justify-content:center;padding:11px 18px;border-radius:9px;
  background:linear-gradient(135deg,var(--wc-green),var(--wc-green-dark));color:#fff;font-weight:700;font-size:14px;}
.doc-guide-link{display:inline-flex;align-items:center;padding:11px 16px;border-radius:9px;border:1.5px solid var(--wc-navy);
  color:var(--wc-navy);font-weight:700;font-size:14px;}
@media(min-width:800px){.doc-guide-in{grid-template-columns:1fr 1fr;gap:20px;}}
`;

const DOCTORS_DESCRIPTION = "Find the best doctors in Chennai and ethical specialists in India. Search a gastroenterologist, dentist, neurologist, PCOD doctor, weight loss doctor or dermatologist in Chennai, then book an online consultation.";

const DOCTORS_PAGE_JSONLD = {
  "@type": "MedicalWebPage",
  "name": "Find Specialist Doctors in Chennai",
  "description": DOCTORS_DESCRIPTION,
  "url": "https://www.wecare4all.in/doctors",
  "audience": { "@type": "MedicalAudience", "audienceType": "Patient" },
  "publisher": { "@type": "MedicalBusiness", "name": "We Care 4 'all'", "url": "https://www.wecare4all.in/" },
};


// ── Doctor Card ───────────────────────────────────────────────
function DoctorCard({ doc, onBook }) {
  const { t } = useTranslation();
  const primarySpec = doc.specializations?.[0] || doc.specialization;
  return (
    <div className="doc-card">
      <div style={{height:"220px",background:"#f0f6fc",overflow:"hidden",position:"relative"}}>
        {doc.photo_url
          ? <img loading="lazy" src={doc.photo_url} alt={[doc.full_name, primarySpec].filter(Boolean).join(", ")}
              style={{width:"100%",height:"100%",objectFit:"contain",objectPosition:"center",background:"#f0f6fc"}}/>
          : <div style={{width:"100%",height:"100%",display:"flex",alignItems:"center",
              justifyContent:"center",background:"linear-gradient(135deg,var(--wc-navy),var(--wc-navy-mid))"}}>
              <span style={{fontFamily:"'Manrope',sans-serif",fontSize:"52px",
                fontWeight:"700",color:"#fff"}}>
                {doc.full_name?.[0]||"D"}
              </span>
            </div>}
        {doc.available_now&&
          <div style={{position:"absolute",top:"8px",left:"8px",display:"flex",alignItems:"center",gap:"5px",
            background:"var(--wc-green-light)",color:"#fff",fontSize:"10px",fontWeight:"700",
            padding:"3px 9px",borderRadius:"50px",fontFamily:"'Inter',sans-serif",
            boxShadow:"0 2px 8px rgba(16,185,129,.45)"}}>
            <span style={{width:"6px",height:"6px",borderRadius:"50%",background:"#fff",
              display:"inline-block",animation:"pulse 1.6s ease-in-out infinite"}}/>
            {t("doctorsPage.card.availableNow")}
          </div>}
        <div style={{position:"absolute",top:"8px",right:"8px",display:"flex",gap:"4px",flexDirection:"column"}}>
          {doc.available_online&&
            <span style={{background:"var(--wc-green)",color:"#fff",fontSize:"10px",fontWeight:"700",
              padding:"2px 8px",borderRadius:"50px",fontFamily:"'Inter',sans-serif"}}>{t("doctorDashboard.type.video")}</span>}
          {doc.available_in_person&&
            <span style={{background:"#7c3aed",color:"#fff",fontSize:"10px",fontWeight:"700",
              padding:"2px 8px",borderRadius:"50px",fontFamily:"'Inter',sans-serif"}}>{t("doctorDashboard.type.inperson")}</span>}
          {doc.available_home&&
            <span style={{background:"var(--wc-teal)",color:"#fff",fontSize:"10px",fontWeight:"700",
              padding:"2px 8px",borderRadius:"50px",fontFamily:"'Inter',sans-serif"}}>{t("doctorDashboard.type.home")}</span>}
        </div>
      </div>
      <div style={{padding:"16px"}}>
        <h3 style={{fontSize:"17px",fontWeight:"700",color:"var(--wc-navy)",margin:"0 0 2px"}}>
          {doc.full_name}
        </h3>
        <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",color:"var(--wc-green)",
          fontWeight:"600",margin:"0 0 4px"}}>
          {/* Aug 2026 (client request — multiple specializations per
              doctor): show every specialization the doctor holds, not
              just the first one, since a doctor found under a
              secondary specialty filter should still see all of their
              specialties here, not just their "primary" one. Falls
              back to the legacy single field for any doctor whose
              specializations array hasn't been populated yet. */}
          {(doc.specializations && doc.specializations.length ? doc.specializations : [doc.specialization]).filter(Boolean).join(" · ")}
        </p>
        <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"var(--wc-muted)",
          margin:"0 0 10px",fontWeight:"300"}}>
          {[doc.qualification,doc.experience_yrs&&`${doc.experience_yrs}+ yrs`].filter(Boolean).join(" · ")}
          {doc.registration_number&&
            <><br/><span style={{fontSize:"10.5px",color:"#6b7688"}}>{t("doctorsPage.card.regNo")} {doc.registration_number}</span></>}
        </p>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",
          padding:"8px 0",borderTop:"1px solid #f1f5f9",borderBottom:"1px solid #f1f5f9",
          marginBottom:"12px"}}>
          <div>
            <div style={{display:"flex",alignItems:"center",gap:"4px",marginBottom:"5px"}}>
              <span style={{color:"#fbbf24",fontSize:"13px"}}>★</span>
              <span style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",
                fontWeight:"700",color:"var(--wc-navy)"}}>{doc.rating||"—"}</span>
              <span style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",
                color:"#6b7688"}}>{t("doctorsPage.card.reviews",{count:doc.total_reviews||0})}</span>
            </div>
            {doc.rating_breakdown && doc.total_reviews > 0 && (
              <div style={{display:"flex",flexDirection:"column",gap:"2px"}}>
                {[5,4,3,2,1].map(star => {
                  const count = doc.rating_breakdown[String(star)] || 0;
                  const pct   = doc.total_reviews > 0
                    ? Math.round((count / doc.total_reviews) * 100) : 0;
                  return (
                    <div key={star} style={{display:"flex",alignItems:"center",gap:"4px"}}>
                      <span style={{fontFamily:"'Inter',sans-serif",fontSize:"9px",
                        color:"#6b7688",width:"6px",textAlign:"right",flexShrink:0}}>
                        {star}
                      </span>
                      <span style={{color:"#fbbf24",fontSize:"8px",flexShrink:0}}>★</span>
                      <div style={{flex:1,height:"4px",background:"#f1f5f9",
                        borderRadius:"2px",overflow:"hidden"}}>
                        <div style={{width:`${pct}%`,height:"100%",borderRadius:"2px",
                          background: star>=4?"#fbbf24":star===3?"#fb923c":"#f87171",
                          transition:"width .3s"}}/>
                      </div>
                      <span style={{fontFamily:"'Inter',sans-serif",fontSize:"9px",
                        color:"#6b7688",width:"16px",textAlign:"right",flexShrink:0}}>
                        {count}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          {doc.consultation_fee>0&&
            <span style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",
              fontWeight:"700",color:"var(--wc-green)",flexShrink:0,alignSelf:"flex-start"}}>
              ₹{doc.consultation_fee}
            </span>}
        </div>
        {doc.location&&
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"#6b7688",
            marginBottom:"10px"}}>📍 {doc.location}</p>}
        <Link to={`/doctors/${doc.id}`} style={{display:"block",textAlign:"center",marginBottom:"8px",
          fontFamily:"'Inter',sans-serif",fontSize:"13px",fontWeight:"700",color:"var(--wc-teal)"}}>
          View profile
        </Link>
        <button className="btn-book" onClick={()=>onBook(doc)}>
          {t("doctorsPage.card.bookBtn")}
        </button>
      </div>
    </div>
  );
}

// ── Booking Modal ─────────────────────────────────────────────
export function BookingModal({ doc, onClose, onSuccess }) {
  const { t } = useTranslation();
  const { user, isLoggedIn } = useAuth();
  const [date,     setDate]     = useState("");
  const [slots,    setSlots]    = useState([]);
  const [onLeave,  setOnLeave]  = useState(null); // null | reason string
  const [selSlot,  setSelSlot]  = useState("");
  const [loading2, setLoading2] = useState(false);
  const [preview,     setPreview]     = useState([]); // 7-day availability preview
  const [previewWeek, setPreviewWeek] = useState(0);  // week offset from today
  const [previewLoad, setPreviewLoad] = useState(false);
  const [apptType, setApptType] = useState(
    doc.available_online ? "video" : doc.available_in_person ? "inperson" : "home"
  );
  const [familyMembers, setFamilyMembers] = useState([]);
  const [bookingFor,    setBookingFor]    = useState("self"); // "self" | a family_member id
  const [form, setForm] = useState({
    patient_name:   user?.name||"",
    patient_email:  user?.email||"",
    patient_mobile: user?.mobile||"",
    patient_age:"", patient_gender:"", patient_state:"", symptoms:"", patient_address:"",
  });
  const [loading, setLoading] = useState(false);
  const [err,     setErr]     = useState("");
  const [done,    setDone]    = useState(false);
  const [sponsored, setSponsoredBy] = useState(null);

  const minDate = new Date();
  minDate.setDate(minDate.getDate()+1);
  const minStr = new Date(minDate.getTime() - minDate.getTimezoneOffset()*60000).toISOString().split("T")[0];

  // Fetch 7-day availability preview — fires on mount and when the
  // doctor picker week changes (← / → buttons in the mini-calendar).
  const fetchPreview = async (weekOffset = 0) => {
    setPreviewLoad(true);
    try {
      const base   = new Date();
      base.setDate(base.getDate() + 1 + weekOffset * 7); // start from tomorrow
      const from   = new Date(base.getTime() - base.getTimezoneOffset()*60000).toISOString().split("T")[0];
      const res    = await fetch(`${API}/doctors/${doc.id}/availability-preview?from_date=${from}`);
      const json   = await res.json();
      setPreview(json.preview || []);
    } catch { setPreview([]); }
    finally { setPreviewLoad(false); }
  };

  useEffect(() => { fetchPreview(0); }, []);

  useEffect(() => {
    if (!isLoggedIn) return;
    (async () => {
      try {
        const token = localStorage.getItem("wc4a_token");
        const res   = await fetch(`${API}/family-members`, { headers:{ Authorization:`Bearer ${token}` }});
        const json  = await res.json();
        setFamilyMembers(json.family_members || []);
      } catch { setFamilyMembers([]); }
    })();
  }, [isLoggedIn]);

  const calcAge = (dob) => {
    if (!dob) return "";
    const d = new Date(dob), now = new Date();
    let age = now.getFullYear() - d.getFullYear();
    if (now.getMonth() < d.getMonth() || (now.getMonth()===d.getMonth() && now.getDate()<d.getDate())) age--;
    return age >= 0 ? String(age) : "";
  };

  const handleBookingForChange = (val) => {
    setBookingFor(val);
    if (val === "self") {
      setForm(p => ({ ...p,
        patient_name: user?.name||"", patient_age:"", patient_gender:"" }));
    } else {
      const m = familyMembers.find(fm => fm.id === val);
      if (m) {
        setForm(p => ({ ...p,
          patient_name: m.full_name,
          patient_age:  calcAge(m.date_of_birth),
          patient_gender: m.gender || "",
        }));
      }
    }
  };

  const [waitlistStatus, setWaitlistStatus] = useState(null); // null | "joining" | "joined" | "error"
  const [waitlistMsg, setWaitlistMsg] = useState("");

  const joinWaitlist = async () => {
    setWaitlistStatus("joining");
    try {
      const res = await fetch(`${API}/waitlist`, {
        method: "POST",
        headers: { "Content-Type":"application/json", Authorization:`Bearer ${localStorage.getItem("wc4a_token")}` },
        body: JSON.stringify({ doctor_id: doc.id, preferred_date: date }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.detail || t("doctorsPage.modal.errors.waitlistFailed"));
      setWaitlistMsg(json.message);
      setWaitlistStatus("joined");
    } catch (ex) {
      setWaitlistMsg(ex.message);
      setWaitlistStatus("error");
    }
  };

  const fetchSlots = async(d)=>{
    setLoading2(true); setSlots([]); setSelSlot(""); setOnLeave(null);
    try{
      const res = await fetch(`${API}/doctors/${doc.id}/slots?date_str=${d}`,
        {headers:{Authorization:`Bearer ${localStorage.getItem("wc4a_token")}`}});
      const json = await res.json();
      setSlots(json.slots||[]);
      setOnLeave(json.on_leave ? (json.message || t("doctorsPage.modal.errors.onLeave")) : null);
    }catch{setSlots([]);}
    finally{setLoading2(false);}
  };

  const handleDate=(d)=>{setDate(d);setWaitlistStatus(null);if(d)fetchSlots(d);};

  const handleSubmit=async(e)=>{
    e.preventDefault();
    if(loading)return;
    setErr("");
    // Video is an immediate/on-demand booking — no calendar slot to
    // validate, book for right now and let the doctor accept from there.
    const isVideo = apptType === "video";
    let bookDate = date, bookTime = selSlot;
    if (isVideo) {
      const now = new Date();
      bookDate = new Date(now.getTime() - now.getTimezoneOffset()*60000).toISOString().split("T")[0];
      bookTime = `${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}`;
    } else {
      if(!date){setErr(t("doctorsPage.modal.errors.selectDate"));return;}
      if(!selSlot){setErr(t("doctorsPage.modal.errors.selectSlot"));return;}
    }
    if(!form.patient_name||!form.patient_email||!form.patient_mobile){
      setErr(t("doctorsPage.modal.errors.requiredFields"));return;
    }
    if(apptType==="home" && !form.patient_address?.trim()){
      setErr(t("doctorsPage.modal.errors.homeAddressRequired"));return;
    }
    setLoading(true);
    try{
      const token = localStorage.getItem("wc4a_token");
      const res=await fetch(`${API}/appointments/book`,{
        method:"POST",
        headers:{"Content-Type":"application/json",
          ...(token ? {Authorization:`Bearer ${token}`} : {})},
        body:JSON.stringify({doctor_id:doc.id,appointment_date:bookDate,
          appointment_time:bookTime,appointment_type:apptType,...form,
          patient_age:form.patient_age?parseInt(form.patient_age):null,
          family_member_id: bookingFor!=="self" ? bookingFor : null}),
      });
      const json=await res.json();
      if(!res.ok)throw new Error(json.detail||t("doctorsPage.modal.errors.bookingFailed"));
      // Was only checking is_company_sponsored — a patient covered by a
      // paid Family Health Plan (individual_subscriptions) got marked
      // payment_status="paid" on the backend but the frontend still sent
      // them to the payment page anyway, asking them to pay again for a
      // visit their plan already covered.
      setSponsoredBy(json.is_company_sponsored ? "company" : (json.is_individual_sponsored ? "plan" : null));
      const covered = !!json.is_company_sponsored || !!json.is_individual_sponsored;
      trackAppointmentBook("doctors");
      setDone(true);
      setTimeout(()=>{onSuccess(json.appointment_id, covered);onClose();},2000);
    }catch(ex){setErr(ex.message);}
    finally{setLoading(false);}
  };

  const set=(k,v)=>setForm(p=>({...p,[k]:v}));

  return(
    <div className="modal-bg" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="modal-box">
        {/* Header */}
        <div style={{background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",
          padding:"16px 20px",display:"flex",justifyContent:"space-between",alignItems:"center",
          position:"sticky",top:0,zIndex:1}}>
          <div>
            <h3 style={{color:"#fff",fontSize:"17px",fontWeight:"700",margin:0}}>{t("doctorsPage.modal.title")}</h3>
            <p style={{fontFamily:"'Inter',sans-serif",color:"rgba(255,255,255,.78)",
              fontSize:"12px",margin:0}}>{doc.full_name} · {(doc.specializations && doc.specializations.length ? doc.specializations.join(", ") : doc.specialization)}</p>
          </div>
          <button onClick={onClose} style={{background:"rgba(255,255,255,.15)",border:"none",
            color:"#fff",width:"34px",height:"34px",borderRadius:"8px",cursor:"pointer",
            fontSize:"20px",display:"flex",alignItems:"center",justifyContent:"center"}}>×</button>
        </div>

        {done?(
          <div style={{padding:"48px 24px",textAlign:"center"}}>
            <div style={{fontSize:"48px",marginBottom:"14px"}}>✅</div>
            <h3 style={{fontSize:"20px",fontWeight:"700",color:"var(--wc-navy)",marginBottom:"8px"}}>
              {t("doctorsPage.modal.bookedTitle")}
            </h3>
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",color:"var(--wc-muted)"}}>
              {t("doctorsPage.modal.bookedDesc",{email:form.patient_email})}<br/>
              {sponsored==="company"
                ? "This consultation is covered by your employer — no payment needed."
                : sponsored==="plan"
                ? "This consultation is covered by your Family Health Plan — no payment needed."
                : t("doctorsPage.modal.bookedRedirect")}
            </p>
          </div>
        ):(
          <form onSubmit={handleSubmit} style={{padding:"18px 20px"}}>
            {(doc.registration_number||doc.certifications||doc.awards)&&
              <div style={{background:"var(--wc-warm-white)",border:"1px solid var(--wc-border)",borderRadius:"9px",
                padding:"11px 13px",marginBottom:"14px"}}>
                {doc.registration_number&&
                  <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11.5px",color:"var(--wc-muted)",margin:"0 0 4px"}}>
                    <strong style={{color:"#374151"}}>{t("doctorsPage.modal.regNo")}</strong> {doc.registration_number}
                  </p>}
                {doc.certifications&&
                  <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11.5px",color:"var(--wc-muted)",margin:"0 0 4px"}}>
                    <strong style={{color:"#374151"}}>{t("doctorsPage.modal.certifications")}</strong> {doc.certifications}
                  </p>}
                {doc.awards&&
                  <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11.5px",color:"var(--wc-muted)",margin:0}}>
                    <strong style={{color:"#374151"}}>{t("doctorsPage.modal.awards")}</strong> {doc.awards}
                  </p>}
              </div>}
            {/* Type */}
            <div style={{marginBottom:"14px"}}>
              <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",fontWeight:"700",
                color:"#374151",marginBottom:"8px"}}>{t("doctorsPage.modal.consultType")}</p>
              <div style={{display:"flex",gap:"8px",flexWrap:"wrap"}}>
                {[
                  {id:"video",    label:t("doctorDashboard.type.video"),     show:doc.available_online},
                  {id:"inperson", label:t("doctorDashboard.type.inperson"),  show:doc.available_in_person},
                  {id:"home",     label:t("doctorDashboard.type.home"), show:doc.available_home},
                ].filter(ty=>ty.show).map(ty=>(
                  <button key={ty.id} type="button" onClick={()=>setApptType(ty.id)}
                    style={{padding:"8px 14px",borderRadius:"8px",border:"1.5px solid",
                      fontFamily:"'Inter',sans-serif",fontSize:"13px",fontWeight:"600",
                      cursor:"pointer",transition:"all .2s",
                      borderColor:apptType===ty.id?"var(--wc-green)":"var(--wc-border)",
                      background:apptType===ty.id?"var(--wc-sage)":"var(--wc-warm-white)",
                      color:apptType===ty.id?"var(--wc-green)":"var(--wc-muted)"}}>
                    {ty.label}
                  </button>
                ))}
              </div>
            </div>

            {apptType === "video" && (
              <div style={{background:"#eff8ff",border:"1px solid #93c5fd",borderRadius:"9px",
                padding:"11px 13px",marginBottom:"14px"}}>
                <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",
                  color:"var(--wc-teal)",margin:0,lineHeight:"1.6"}}>
                  {t("doctorsPage.modal.videoNote")}
                </p>
              </div>
            )}

            {/* Date + Slots — only for In-Person / Home Visit. Video is an
                immediate/on-demand booking: no calendar slot to pick,
                the doctor accepts and the call happens as soon as
                they're ready, so none of this applies. */}
            {apptType !== "video" && (
              <>
            <div style={{marginBottom:"12px"}}>
              <p className="dc-lbl">{t("doctorsPage.modal.selectDate")}</p>

              {/* 7-day availability preview mini-calendar */}
              <div style={{marginBottom:"10px"}}>
                {/* Week navigation */}
                <div style={{display:"flex",justifyContent:"space-between",
                  alignItems:"center",marginBottom:"6px"}}>
                  <button type="button"
                    onClick={()=>{const w=previewWeek-1;setPreviewWeek(w);fetchPreview(w);}}
                    disabled={previewWeek<=0}
                    style={{background:"none",border:"none",cursor:previewWeek<=0?"not-allowed":"pointer",
                      color:previewWeek<=0?"var(--wc-border)":"var(--wc-muted)",fontSize:"16px",padding:"0 4px"}}>
                    ‹
                  </button>
                  <span style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",
                    color:"#6b7688",fontWeight:"600"}}>
                    {previewLoad ? t("doctorsPage.modal.loading") : t("doctorsPage.modal.tapDateToSelect")}
                  </span>
                  <button type="button"
                    onClick={()=>{const w=previewWeek+1;setPreviewWeek(w);fetchPreview(w);}}
                    style={{background:"none",border:"none",cursor:"pointer",
                      color:"var(--wc-muted)",fontSize:"16px",padding:"0 4px"}}>
                    ›
                  </button>
                </div>

                {/* 7 day cells */}
                <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:"4px"}}>
                  {preview.map(day => {
                    const d       = new Date(day.date + "T00:00:00");
                    const dayNum  = d.getDate();
                    const dayName = d.toLocaleDateString("en-IN",{weekday:"short"}).slice(0,2);
                    const isSelected = date === day.date;
                    const isPast     = day.date < minStr;
                    const DOT_COLOR  = {
                      available: "#22c55e",
                      limited:   "#f59e0b",
                      full:      "#ef4444",
                      none:      "var(--wc-border)",
                    };
                    const BG = isSelected ? "var(--wc-green)" : "var(--wc-warm-white)";
                    const TXT = isSelected ? "#fff" : isPast ? "#d1d5db" : "var(--wc-navy)";
                    return (
                      <button key={day.date} type="button" className="dc-daybtn"
                        disabled={isPast || day.status==="none" || day.status==="full"}
                        onClick={()=>!isPast && day.status!=="none" && handleDate(day.date)}
                        aria-pressed={isSelected}
                        aria-label={`${dayName} ${dayNum}, ${day.status==="none"||day.status==="full"?"unavailable":day.status}`}
                        style={{
                          display:"flex",flexDirection:"column",alignItems:"center",
                          gap:"3px",padding:"6px 2px",borderRadius:"8px",border:"none",
                          background: BG,
                          cursor: isPast||day.status==="none"||day.status==="full"
                            ? "not-allowed" : "pointer",
                          opacity: isPast ? 0.4 : 1,
                          boxShadow: isSelected ? "0 2px 8px rgba(91,158,50,.3)" : "none",
                          transition:"all .15s",
                        }}>
                        <span style={{fontFamily:"'Inter',sans-serif",fontSize:"9px",
                          fontWeight:"600",color:isSelected?"rgba(255,255,255,.8)":"#6b7688"}}>
                          {dayName}
                        </span>
                        <span style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",
                          fontWeight:"700",color:TXT}}>
                          {dayNum}
                        </span>
                        <div style={{width:"5px",height:"5px",borderRadius:"50%",
                          background: isSelected ? "rgba(255,255,255,.8)"
                            : DOT_COLOR[day.status] || "var(--wc-border)",
                          flexShrink:0}}/>
                      </button>
                    );
                  })}
                </div>

                {/* Legend */}
                <div style={{display:"flex",gap:"10px",marginTop:"5px",
                  justifyContent:"flex-end",flexWrap:"wrap"}}>
                  {[["#22c55e",t("doctorsPage.modal.legend.available")],["#f59e0b",t("doctorsPage.modal.legend.limited")],
                    ["#ef4444",t("doctorsPage.modal.legend.full")],["var(--wc-border)",t("doctorsPage.modal.legend.unavailable")]].map(([c,l])=>(
                    <div key={l} style={{display:"flex",alignItems:"center",gap:"3px"}}>
                      <div style={{width:"6px",height:"6px",borderRadius:"50%",background:c}}/>
                      <span style={{fontFamily:"'Inter',sans-serif",fontSize:"9px",
                        color:"#6b7688"}}>{l}</span>
                    </div>
                  ))}
                </div>
              </div>

              <input type="date" min={minStr} value={date}
                onChange={e=>handleDate(e.target.value)} className="dc-inp"/>
            </div>

            {/* Slots */}
            {date&&(
              <div style={{marginBottom:"14px"}}>
                <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",fontWeight:"700",
                  color:"#374151",marginBottom:"8px"}}>
                  {t("doctorsPage.modal.availableSlots")}
                  {loading2&&<span style={{color:"#6b7688",fontWeight:"400"}}>{t("doctorsPage.modal.loadingSlots")}</span>}
                </p>
                {!loading2&&slots.length===0&&
                  <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",
                    color:"#6b7688",fontStyle:"italic"}}>
                    {t("doctorsPage.modal.noSlots")}
                  </p>}
                <div style={{display:"flex",flexWrap:"wrap",gap:"7px"}}>
                  {slots.map(s=>(
                    <button key={s.time_24} type="button" disabled={!s.available}
                      onClick={()=>setSelSlot(s.time_24)}
                      className={`slot-btn${selSlot===s.time_24?" sel":""}`}>
                      {s.time_12}
                    </button>
                  ))}
                </div>
                {apptType==="inperson" && selSlot && (() => {
                  const addr = slots.find(s=>s.time_24===selSlot)?.address;
                  return addr ? (
                    <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",
                      color:"var(--wc-teal)",marginTop:"8px",background:"#eff8ff",
                      border:"1px solid #bae6fd",borderRadius:"8px",padding:"8px 11px"}}>
                      📍 <strong>{t("doctorsPage.modal.clinicAddress")}</strong> {addr}
                    </p>
                  ) : (
                    <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",
                      color:"#92400e",marginTop:"8px",fontStyle:"italic"}}>
                      {t("doctorsPage.modal.clinicAddressUnset")}
                    </p>
                  );
                })()}
                {!loading2 && !slots.some(s=>s.available) && (
                  <div style={{marginTop:"10px",background: onLeave?"#fef2f2":"#fffbeb",
                    border:`1px solid ${onLeave?"#fecaca":"#fde68a"}`,
                    borderRadius:"9px",padding:"11px 13px"}}>
                    {onLeave ? (
                      <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",color:"#991b1b",margin:0}}>
                        🚫 {t("doctorsPage.modal.chooseDifferentDate",{reason:onLeave})}
                      </p>
                    ) : waitlistStatus==="joined" ? (
                      <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",color:"#15803d",margin:0}}>
                        ✅ {waitlistMsg}
                      </p>
                    ) : (
                      <>
                        <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",color:"#92400e",margin:"0 0 8px"}}>
                          {t("doctorsPage.modal.waitlistPrompt")}
                        </p>
                        <button type="button" onClick={joinWaitlist} disabled={waitlistStatus==="joining"}
                          style={{padding:"8px 16px",borderRadius:"8px",background:"#d97706",
                            border:"none",color:"#fff",fontFamily:"'Inter',sans-serif",
                            fontWeight:"600",fontSize:"12.5px",cursor:"pointer"}}>
                          {waitlistStatus==="joining" ? t("doctorsPage.modal.joining") : t("doctorsPage.modal.joinWaitlist")}
                        </button>
                        {waitlistStatus==="error" &&
                          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"#dc2626",margin:"6px 0 0"}}>
                            ⚠ {waitlistMsg}
                          </p>}
                      </>
                    )}
                  </div>
                )}
              </div>
            )}
              </>
            )}

            {/* Booking for — only shown if the patient has saved family members */}
            {familyMembers.length > 0 && (
              <div style={{marginBottom:"14px"}}>
                <label className="dc-lbl" htmlFor="public-doctors-booking-for">{t("doctorsPage.modal.bookingFor")}</label>
                <select id="public-doctors-booking-for" value={bookingFor} onChange={e=>handleBookingForChange(e.target.value)} className="dc-inp">
                  <option value="self">{t("doctorsPage.modal.myself")}</option>
                  {familyMembers.map(m=>(
                    <option key={m.id} value={m.id}>{m.full_name} ({m.relationship})</option>
                  ))}
                </select>
              </div>
            )}

            {/* Patient Details */}
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",fontWeight:"700",
              color:"var(--wc-green)",letterSpacing:"1.5px",textTransform:"uppercase",
              borderBottom:"1px solid var(--wc-border)",paddingBottom:"6px",marginBottom:"12px"}}>
              {t("doctorsPage.modal.patientDetails")}
            </p>
            <div className="form-grid" style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"10px"}}>
              <div style={{gridColumn:"span 2"}}>
                <label className="dc-lbl" htmlFor="public-doctors-full-name">{t("doctorsPage.modal.fullName")}</label>
                <input id="public-doctors-full-name" value={form.patient_name}
                  onChange={e=>set("patient_name",e.target.value)}
                  className="dc-inp" placeholder={t("doctorsPage.modal.fullNamePlaceholder")}/>
              </div>
              {apptType==="home" && (
                <div style={{gridColumn:"span 2"}}>
                  <label className="dc-lbl" htmlFor="public-doctors-home-address">
                    {t("doctorsPage.modal.homeVisitAddress")}
                  </label>
                  <textarea id="public-doctors-home-address" value={form.patient_address}
                    onChange={e=>set("patient_address",e.target.value)}
                    className="dc-inp" rows={2} style={{resize:"vertical"}}
                    placeholder={t("doctorsPage.modal.homeVisitAddressPlaceholder")}/>
                  <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",
                    color:"#6b7688",marginTop:"4px"}}>
                    {t("doctorsPage.modal.homeVisitNote")}
                  </p>
                </div>
              )}
              <div>
                <label className="dc-lbl" htmlFor="public-doctors-email">{t("doctorsPage.modal.email")}</label>
                <input id="public-doctors-email" type="email" value={form.patient_email}
                  onChange={e=>set("patient_email",e.target.value)}
                  className="dc-inp" placeholder={t("doctorsPage.modal.emailPlaceholder")}/>
              </div>
              <div>
                <label className="dc-lbl" htmlFor="public-doctors-mobile">{t("doctorsPage.modal.mobile")}</label>
                <input id="public-doctors-mobile" type="tel" value={form.patient_mobile}
                  onChange={e=>set("patient_mobile",e.target.value)}
                  className="dc-inp" placeholder={t("doctorsPage.modal.mobilePlaceholder")}/>
              </div>
              <div>
                <label className="dc-lbl" htmlFor="public-doctors-age">{t("doctorsPage.modal.age")}</label>
                {/* autoComplete="off" (Aug 2026 — "age is fetching from
                    where, i haven't given age anywhere"): this field had
                    no autocomplete attribute at all, which some browsers
                    treat as an invitation to suggest/silently prefill a
                    previously-typed value for a same-shaped field from
                    browser form history — a real risk on a shared/public
                    computer where a different person's earlier test entry
                    could resurface here. There's no code path that sets
                    this from the person's account (it's blank by default
                    for "self" bookings — see handleBookingForChange
                    above; it only ever gets a value from a selected
                    family member's stored date of birth, or from what's
                    typed directly into this box), so this closes the one
                    remaining way a value could appear without the person
                    typing it into this box themselves this time. */}
                <input id="public-doctors-age" name="wc4a-appointment-patient-age" autoComplete="off"
                  type="number" onWheel={e=>e.currentTarget.blur()} value={form.patient_age}
                  onChange={e=>set("patient_age",e.target.value)}
                  className="dc-inp" placeholder="35" min="1" max="120"/>
              </div>
              <div>
                <label className="dc-lbl" htmlFor="public-doctors-gender">{t("doctorsPage.modal.gender")}</label>
                <select id="public-doctors-gender" value={form.patient_gender}
                  onChange={e=>set("patient_gender",e.target.value)} className="dc-inp">
                  <option value="">{t("doctorsPage.modal.genderSelect")}</option>
                  <option value="male">{t("doctorsPage.modal.genderMale")}</option>
                  <option value="female">{t("doctorsPage.modal.genderFemale")}</option>
                  <option value="other">{t("doctorsPage.modal.genderOther")}</option>
                </select>
              </div>
              <div style={{gridColumn:"span 2"}}>
                <label className="dc-lbl" htmlFor="public-doctors-state">{t("doctorsPage.modal.state")}</label>
                <input id="public-doctors-state" value={form.patient_state}
                  onChange={e=>set("patient_state",e.target.value)}
                  className="dc-inp" placeholder={t("doctorsPage.modal.statePlaceholder")}/>
              </div>
              <div style={{gridColumn:"span 2"}}>
                <label className="dc-lbl" htmlFor="public-doctors-symptoms-reason">{t("doctorsPage.modal.symptoms")}</label>
                <textarea id="public-doctors-symptoms-reason" value={form.symptoms}
                  onChange={e=>set("symptoms",e.target.value)}
                  className="dc-inp" rows={2} style={{resize:"vertical"}}
                  placeholder={t("doctorsPage.modal.symptomsPlaceholder")}/>
              </div>
            </div>

            {err&&<p style={{fontFamily:"'Inter',sans-serif",color:"#ef4444",
              fontSize:"13px",margin:"10px 0 0"}}>⚠ {err}</p>}

            <button type="submit" disabled={loading} className="btn-book"
              style={{marginTop:"14px"}}>
              {loading
                ?<span style={{display:"inline-flex",alignItems:"center",gap:"8px",justifyContent:"center"}}>
                    <span style={{width:"14px",height:"14px",border:"2px solid rgba(255,255,255,.4)",
                      borderTop:"2px solid #fff",borderRadius:"50%",
                      animation:"spin .75s linear infinite",display:"inline-block"}}/>
                    {t("doctorsPage.modal.booking")}
                  </span>
                :t("doctorsPage.modal.confirmBooking")}
            </button>

            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",
              color:"#6b7688",textAlign:"center",marginTop:"8px"}}>
              {t("doctorsPage.modal.secureNote")}
            </p>
          </form>
        )}
      </div>
    </div>
  );
}

// ── MAIN PAGE ─────────────────────────────────────────────────
export default function Doctors() {
  const { t } = useTranslation();
  const { isLoggedIn } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [doctors, setDoctors] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [availNowOnly, setAvailNowOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [spec,    setSpec]    = useState(() => searchParams.get("specialization") || "All");
  const [type,    setType]    = useState(() => {
    const q = searchParams.get("type");
    return ["video","home","inperson"].includes(q) ? q : "all";
  });
  // Aug 2026 (client request — SymptomChecker widget routing a few
  // entries straight to a named doctor via /doctors?search=X): this
  // used to only ever be set by typing in the on-page search box —
  // never seeded from the URL on load, unlike `spec` just above. A
  // link built with ?search= would land here with the param sitting
  // unused in the URL and an empty search box, silently not filtering
  // anything.
  const [search,  setSearch]  = useState(() => searchParams.get("search") || "");
  const [bookDoc, setBookDoc] = useState(null);

  // Loaded live from the real specialties table (same one the admin
  // panel manages) instead of a hardcoded list — a hardcoded list
  // silently drifts out of sync with whatever admin actually has
  // active (renamed specialties, newly added ones like a "test"
  // specialty, deactivated ones) and any mismatch here means the
  // filter can select a value with zero matching doctors even when
  // doctors under that real specialty exist.
  const [specOptions, setSpecOptions] = useState(["All"]);
  useEffect(() => {
    (async () => {
      try {
        const res = await fetchWithRetry(`${API}/specialties`);
        const json = await res.json();
        setSpecOptions(["All", ...((json.specialties || []).map((s) => s.name))]);
      } catch { /* keep just "All" if this fails — filter still works, just fewer options shown */ }
    })();
  }, []);
  const SPEC_VALUES = specOptions;
  const TYPES = [
    { id:"all",      label:t("doctorsPage.types.all"), icon:"🏥" },
    { id:"video",    label:t("doctorsPage.types.video"),     icon:"🎥" },
    { id:"inperson", label:t("doctorsPage.types.inperson"), icon:"🏥" },
    { id:"home",     label:t("doctorsPage.types.home"),icon:"🏠" },
  ];

  useEffect(()=>{
    window.scrollTo(0,0);
    fetchDoctors(spec, type, search);
  },[]);

  const fetchDoctors=async(s="All",t="all",q="")=>{
    setLoading(true);
    setLoadError(false);
    try{
      const p=new URLSearchParams();
      if(s!=="All")p.set("specialization",s);
      if(t!=="all")p.set("type",t);
      if(q)p.set("search",q);
      p.set("page","1");
      const res=await fetchWithRetry(`${API}/doctors?${p}`);
      if(!res.ok) throw new Error(`HTTP ${res.status}`);
      const json=await res.json();
      setDoctors(json.doctors||[]);
      setHasMore(!!json.has_more);
      setPage(1);
    }catch{setDoctors([]);setHasMore(false);setLoadError(true);}
    finally{setLoading(false);}
  };

  // Fetches the next page and appends it to the existing list, rather
  // than replacing it — this is what the pagination added on the
  // backend (list_doctors) is actually for. With today's doctor count
  // this button won't even appear (hasMore stays false until there's
  // more than one page), but it's ready as soon as that changes.
  const loadMoreDoctors=async()=>{
    setLoadingMore(true);
    try{
      const p=new URLSearchParams();
      if(spec!=="All")p.set("specialization",spec);
      if(type!=="all")p.set("type",type);
      if(search)p.set("search",search);
      const nextPage=page+1;
      p.set("page",String(nextPage));
      const res=await fetchWithRetry(`${API}/doctors?${p}`);
      const json=await res.json();
      setDoctors(prev=>[...prev,...(json.doctors||[])]);
      setHasMore(!!json.has_more);
      setPage(nextPage);
    }catch{ /* leave existing list as-is on failure */ }
    finally{setLoadingMore(false);}
  };

  const handleFilter=(ns,nt,nq)=>{
    setSpec(ns);setType(nt);setSearch(nq);
    fetchDoctors(ns,nt,nq);
  };

  // Aug 2026 (client request): booking no longer requires login — a
  // guest can book and only needs to log in at payment time (see
  // Payment.jsx's LoginRequiredModal). BookingModal itself already
  // handles the logged-out case gracefully (skips the family-members
  // fetch, sends no Authorization header).
  const handleBook = (doc) => { setBookDoc(doc); };

  const visibleDoctors = useMemo(
    () => availNowOnly ? doctors.filter(d=>d.available_now) : doctors,
    [doctors, availNowOnly]
  );

  // Memoized — an inline object literal here (recreated every render)
  // made SEO's meta-tag effect re-fire on every re-render, including
  // ones unrelated to the doctor list (e.g. typing in an unrelated
  // filter). See SEO.jsx for the full story — this pattern was also
  // silently scrolling the page back to top.
  const doctorsJsonLd = useMemo(() => {
    const breadcrumb = breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Find a Doctor", path: "/doctors" },
    ]);
    if (visibleDoctors.length === 0) return [breadcrumb, DOCTORS_PAGE_JSONLD];
    return [
      breadcrumb,
      DOCTORS_PAGE_JSONLD,
      {
        "@type": "ItemList",
        "itemListElement": visibleDoctors.slice(0, 30).map((d, i) => ({
          "@type": "ListItem",
          "position": i + 1,
          "item": {
            "@type": "Physician",
            "name": d.full_name,
            "medicalSpecialty": (d.specializations && d.specializations.length ? d.specializations : [d.specialization]).filter(Boolean),
            // No per-doctor detail page exists yet (flagged in the SEO
            // audit as a real gap — long-tail "Dr. X specialty city"
            // searches rank fastest on a dedicated URL, not a shared
            // listing page). Pointing url at this listing page for now
            // is still valid schema, just not the ideal long-term setup.
            "url": `https://www.wecare4all.in/doctors/${d.id}`,
            ...(d.qualification || d.experience_yrs ? {
              "description": [d.qualification, d.experience_yrs && `${d.experience_yrs}+ years experience`].filter(Boolean).join(" · "),
            } : {}),
            ...(d.photo_url ? { "image": d.photo_url } : {}),
            ...(d.location ? {
              "address": { "@type": "PostalAddress", "addressLocality": d.location, "addressCountry": "IN" },
            } : {}),
            ...(d.consultation_fee > 0 ? {
              "priceRange": `₹${d.consultation_fee}`,
            } : {}),
          },
        })),
      },
    ];
  }, [visibleDoctors]);

  return(
    <div className="dc">
      <style>{G}</style>
      <SEO title="Find Specialist Doctors in Chennai"
        path="/doctors"
        description={DOCTORS_DESCRIPTION}
        keywords={PAGE_KEYWORDS.doctors}
        jsonLd={doctorsJsonLd}
      />

      {/* Hero */}
      <section style={{background:"linear-gradient(135deg,var(--wc-navy-deepest),var(--wc-navy) 60%,var(--wc-navy-deep))",
        paddingTop:"40px",position:"relative",overflow:"hidden"}}>
        <div style={{position:"absolute",inset:0,
          backgroundImage:"radial-gradient(rgba(255,255,255,.03) 1px,transparent 1px)",
          backgroundSize:"36px 36px",pointerEvents:"none"}}/>
        <div style={{maxWidth:"1200px",margin:"0 auto",padding:"32px 20px 64px"}}>
          {/* Breadcrumb */}
          <div style={{display:"flex",gap:"6px",alignItems:"center",marginBottom:"14px"}}>
            <Link to="/" style={{color:"rgba(255,255,255,.5)",fontSize:"12px",
              fontFamily:"'Inter',sans-serif"}}>{t("doctorsPage.hero.breadcrumbHome")}</Link>
            <span style={{color:"rgba(255,255,255,.25)"}}>/ </span>
            <span style={{color:"var(--wc-green-pale)",fontSize:"12px",fontFamily:"'Inter',sans-serif"}}>
              {t("doctorsPage.hero.breadcrumbCurrent")}
            </span>
          </div>

          <h1 style={{fontFamily:"'Manrope',sans-serif",
            fontSize:"clamp(28px,5vw,52px)",fontWeight:"700",
            color:"#fff",lineHeight:"1.1",marginBottom:"10px"}}>
            {t("doctorsPage.hero.title")} <span style={{color:"var(--wc-green-lighter)"}}>{t("doctorsPage.hero.titleHighlight")}</span>
          </h1>
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"clamp(14px,2vw,16px)",
            color:"rgba(255,255,255,.65)",maxWidth:"420px",fontWeight:"300",marginBottom:"24px"}}>
            {t("doctorsPage.hero.subtitle")}
          </p>

          {/* Search */}
          <div style={{display:"flex",gap:"8px",maxWidth:"520px",
            background:"rgba(255,255,255,.10)",border:"1px solid rgba(255,255,255,.18)",
            borderRadius:"12px",padding:"6px 6px 6px 14px",backdropFilter:"blur(12px)"}}>
            <span style={{color:"rgba(255,255,255,.5)",fontSize:"16px",
              alignSelf:"center",flexShrink:0}}>🔍</span>
            <input value={search}
              onChange={e=>handleFilter(spec,type,e.target.value)}
              placeholder={t("doctorsPage.hero.searchPlaceholder")}
              style={{flex:1,background:"transparent",border:"none",outline:"none",
                fontFamily:"'Inter',sans-serif",fontSize:"14px",color:"#fff",padding:"8px 0"}}/>
            {search&&
              <button onClick={()=>handleFilter(spec,type,"")}
                style={{background:"rgba(255,255,255,.15)",border:"none",color:"#fff",
                  borderRadius:"8px",padding:"6px 10px",cursor:"pointer",
                  fontFamily:"'Inter',sans-serif",fontSize:"12px"}}>✕</button>}
          </div>
        </div>
        <svg viewBox="0 0 1440 50" xmlns="http://www.w3.org/2000/svg"
          style={{display:"block",width:"100%",marginBottom:"-2px"}}>
          <path d="M0,34 C360,65 1080,8 1440,34 L1440,50 L0,50 Z" fill="#f0f6fc"/>
        </svg>
      </section>

      {/* Filters — sticky below the 72px navbar. (Aug 2026: was
          temporarily 108px while a top contact strip existed above the
          navbar — that strip was removed in favor of a floating call
          button, see CallFloatButton.jsx, so this is back to 72px.) */}
      <section style={{background:"#fff",borderBottom:"1px solid var(--wc-border)",
        padding:"12px 0",position:"sticky",top:"72px",zIndex:80}}>
        <div style={{maxWidth:"1200px",margin:"0 auto",padding:"0 16px"}}>
          {/* Scroll hint gradient */}
          <div style={{position:"relative"}}>
            {/* Type chips */}
            <div className="filter-scroll" style={{marginBottom:"8px"}}>
              {TYPES.map(ty=>(
                <button key={ty.id} onClick={()=>handleFilter(spec,ty.id,search)}
                  className={`filter-chip${type===ty.id?" active":""}`}
                  style={{fontSize:"12px",padding:"6px 14px"}}>
                  {ty.icon} {ty.label}
                </button>
              ))}
            </div>
            {/* Specialty dropdown — scrollable select */}
            <div style={{position:"relative",display:"inline-block",minWidth:"220px"}}>
              <div style={{
                display:"flex",alignItems:"center",gap:"8px",
                padding:"9px 14px",borderRadius:"50px",cursor:"pointer",
                background: spec!=="All"?"var(--wc-sage)":"#fff",
                border: spec!=="All"?"1.5px solid var(--wc-green)":"1.5px solid var(--wc-border)",
                fontFamily:"'Inter',sans-serif",fontSize:"13px",
                color: spec!=="All"?"var(--wc-green)":"#374151",fontWeight:"600",
                userSelect:"none",
              }}
              onClick={e=>{
                const el=document.getElementById("spec-dropdown");
                el.style.display=el.style.display==="block"?"none":"block";
                e.stopPropagation();
              }}>
                <span style={{fontSize:"14px"}}>🩺</span>
                {spec==="All" ? t("doctorsPage.allSpecialties") : spec}
                <span style={{marginLeft:"auto",fontSize:"10px",color:"#6b7688"}}>▼</span>
              </div>
              <div id="spec-dropdown" style={{
                display:"none",position:"absolute",top:"calc(100% + 6px)",left:0,
                zIndex:200,background:"#fff",borderRadius:"14px",
                boxShadow:"0 8px 32px rgba(0,0,0,.15)",
                border:"1px solid var(--wc-border)",
                width:"220px",maxHeight:"280px",overflowY:"auto",
                scrollbarWidth:"thin",
              }}>
                {SPEC_VALUES.map((s,i)=>(
                  <div key={s}
                    onClick={e=>{
                      handleFilter(s,type,search);
                      document.getElementById("spec-dropdown").style.display="none";
                      e.stopPropagation();
                    }}
                    style={{
                      padding:"10px 16px",cursor:"pointer",
                      fontFamily:"'Inter',sans-serif",fontSize:"13px",
                      color: spec===s?"var(--wc-green)":"#374151",
                      fontWeight: spec===s?"700":"400",
                      background: spec===s?"var(--wc-sage)":i===0?"var(--wc-warm-white)":"#fff",
                      borderBottom:"1px solid #f1f5f9",
                      display:"flex",alignItems:"center",gap:"8px",
                      borderRadius: i===0?"14px 14px 0 0":
                        i===SPEC_VALUES.length-1?"0 0 14px 14px":"0",
                    }}
                    onMouseEnter={e=>e.target.style.background="var(--wc-sage)"}
                    onMouseLeave={e=>e.target.style.background=spec===s?"var(--wc-sage)":i===0?"var(--wc-warm-white)":"#fff"}
                  >
                    {spec===s && <span style={{color:"var(--wc-green)",fontSize:"11px"}}>✓</span>}
                    {s==="All"?`🏥 ${t("doctorsPage.allSpecialties")}`:s}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Doctor Grid */}
      <section style={{padding:"28px 0 60px"}}>
        <div style={{maxWidth:"1200px",margin:"0 auto",padding:"0 16px"}}>
          {/* Count bar */}
          <div style={{display:"flex",justifyContent:"space-between",
            alignItems:"center",marginBottom:"12px",flexWrap:"wrap",gap:"8px"}}>
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",color:"var(--wc-muted)"}}>
              {loading
                ? t("doctorsPage.loading")
                : loadError
                  ? ""
                  : t("doctorsPage.doctorsFound",{count:visibleDoctors.length,plural:visibleDoctors.length!==1?"s":""})}
            </p>
            {!isLoggedIn&&
              <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"#6b7688"}}>
                <Link to="/login" style={{color:"var(--wc-green)",fontWeight:"600"}}>{t("doctorsPage.login")}</Link>
                {" "}{t("doctorsPage.toBook")}
              </p>}
          </div>

          {!loading && doctors.some(d=>d.available_now) &&
            <button onClick={()=>setAvailNowOnly(v=>!v)}
              style={{display:"inline-flex",alignItems:"center",gap:"6px",marginBottom:"16px",
                padding:"7px 14px",borderRadius:"50px",cursor:"pointer",
                background: availNowOnly ? "var(--wc-green-light)" : "var(--wc-sage)",
                border: availNowOnly ? "1px solid var(--wc-green-light)" : "1px solid #86efac",
                color: availNowOnly ? "#fff" : "#15803d",
                fontFamily:"'Inter',sans-serif",fontSize:"12.5px",fontWeight:"700"}}>
              <span style={{width:"6px",height:"6px",borderRadius:"50%",
                background: availNowOnly ? "#fff" : "var(--wc-green-light)",display:"inline-block",
                animation:"pulse 1.6s ease-in-out infinite"}}/>
              {availNowOnly ? t("doctorsPage.showingAvailableOnly") : t("doctorsPage.availableNowOnly")}
            </button>}

          {loading?(
            <div style={{padding:"12px 0 40px"}}>
              <ListSkeleton count={6} height={280} />
              <p style={{fontFamily:"'Inter',sans-serif",color:"#6b7688",marginTop:"16px",fontSize:"14px",textAlign:"center"}}>
                {t("doctorsPage.loadingDoctors")}
              </p>
            </div>
          ):loadError?(
            <div style={{padding:"60px 0",textAlign:"center"}}>
              <div style={{fontSize:"44px",marginBottom:"12px"}}>⚠️</div>
              <h3 style={{fontSize:"20px",fontWeight:"700",color:"var(--wc-navy)",marginBottom:"8px"}}>
                Couldn't load doctors
              </h3>
              <p style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",
                color:"var(--wc-muted)",marginBottom:"18px"}}>
                Something went wrong on our end. Please try again.
              </p>
              <button onClick={()=>fetchDoctors(spec,type,search)}
                style={{padding:"10px 22px",borderRadius:"9px",
                  background:"var(--wc-teal)",color:"#fff",border:"none",
                  fontFamily:"'Inter',sans-serif",fontWeight:"600",
                  fontSize:"14px",cursor:"pointer"}}>
                Retry
              </button>
            </div>
          ):visibleDoctors.length===0?(
            <div style={{padding:"60px 0",textAlign:"center"}}>
              <div style={{fontSize:"44px",marginBottom:"12px"}}>👨‍⚕️</div>
              <h3 style={{fontSize:"20px",fontWeight:"700",color:"var(--wc-navy)",marginBottom:"8px"}}>
                {availNowOnly ? t("doctorsPage.noneAvailableNow") : t("doctorsPage.noDoctorsFound")}
              </h3>
              <p style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",
                color:"var(--wc-muted)",marginBottom:"18px"}}>
                {availNowOnly ? t("doctorsPage.tryAllDoctors") : t("doctorsPage.tryDifferentSearch")}
              </p>
              <button onClick={()=>{ setAvailNowOnly(false); handleFilter("All","all",""); }}
                style={{padding:"10px 22px",borderRadius:"9px",
                  background:"var(--wc-green)",color:"#fff",border:"none",
                  fontFamily:"'Inter',sans-serif",fontWeight:"600",
                  fontSize:"14px",cursor:"pointer"}}>
                {t("doctorsPage.clearFilters")}
              </button>
            </div>
          ):(
            <div className="doc-grid" style={{display:"grid",
              gridTemplateColumns:"1fr",gap:"18px"}}>
              {visibleDoctors.map(doc=>(
                <DoctorCard key={doc.id} doc={doc} onBook={handleBook}/>
              ))}
            </div>
          )}
          {hasMore && !availNowOnly && (
            <div style={{textAlign:"center",marginTop:"22px"}}>
              <button onClick={loadMoreDoctors} disabled={loadingMore}
                style={{fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"14px",
                  color:"var(--wc-green)",background:"#fff",border:"1.5px solid var(--wc-green)",
                  padding:"11px 28px",borderRadius:"9px",
                  cursor:loadingMore?"not-allowed":"pointer",opacity:loadingMore?0.6:1}}>
                {loadingMore ? t("doctorsPage.modal.loading") : t("doctorsPage.loadMore")}
              </button>
            </div>
          )}
        </div>
      </section>

      <section className="doc-guide" aria-label="Help choosing care">
        <div className="doc-guide-in">
          <article className="doc-guide-card">
            <h2>Need Help Choosing the Right Specialist?</h2>
            <p>
              Our medical care team helps patients compare qualifications, experience, and hospital options
              in an ethical, unbiased way, so you can choose the specialist who is right for you.
            </p>
            <div className="doc-guide-links">
              <Link className="doc-guide-cta" to="/healthcare-consultancy">Talk to Our Care Team</Link>
            </div>
          </article>
          <article className="doc-guide-card">
            <h2>Multi-Specialty Care Across India</h2>
            <p>
              Find verified specialists across Gastroenterology, Orthopaedics, Neurology, Dermatology,
              Dental, Women's Health (PCOD), and Metabolic/Weight Management, with support for a second
              opinion and coordinated care at our partner hospitals.
            </p>
            <div className="doc-guide-links">
              <Link className="doc-guide-cta" to="/second-opinion">Request a Second Opinion</Link>
              <Link className="doc-guide-link" to="/partner-hospitals">View Partner Hospitals</Link>
            </div>
          </article>
        </div>
      </section>

      {/* Booking Modal */}
      {bookDoc&&(
        <BookingModal
          doc={bookDoc}
          onClose={()=>setBookDoc(null)}
          onSuccess={(appointmentId, isSponsored)=>{
            setBookDoc(null);
            if(appointmentId && bookDoc.consultation_fee>0 && !isSponsored) navigate(`/patient/payment/${appointmentId}`);
          }}
        />
      )}
    </div>
  );
}
