import { useRoleBooking, RoleModal } from "../../components/RoleModal";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useScrollAnimation } from "../../hooks/useScrollAnimation";
import { isEmojiSupported } from "../../utils/emojiSupport";
import { useAuth } from "../../context/AuthContext";
import QuickEnquiryForm from "../../components/QuickEnquiryForm";

// Specialty icons started out as emoji-only. Renders a real <img> instead
// whenever the value looks like a URL (e.g. an icon pasted from
// Flaticon), while staying fully backward-compatible with every
// specialty that already uses an emoji.
function SpecialtyIcon({ icon, size = 20 }) {
  const val = typeof icon === "string" ? icon.trim() : "";
  const isUrl = /^(https?:\/\/|\/)/.test(val);
  const looksLikeHtml = val.startsWith("<");
  if (isUrl) {
    return <img loading="lazy" src={icon} alt="" width={size} height={size} style={{objectFit:"contain",flexShrink:0}}/>;
  }
  return <span style={{fontSize:size,flexShrink:0}}>{looksLikeHtml ? "🏥" : (icon && isEmojiSupported(icon) ? icon : "🏥")}</span>;
}
import SEO, { breadcrumbJsonLd } from "../../components/SEO";
import HospitalCarousel from "../../components/HospitalCarousel";
import { resolveSpecialtyIcon } from "../../utils/specialtyIcon";
const G=`
.hp{font-family:'Inter',sans-serif;color:#1e293b;overflow-x:hidden;}.hp *{box-sizing:border-box;}.hp a{text-decoration:none;}
.hp h1,.hp h2,.hp h3{font-family:'Manrope',sans-serif;}
.reveal{opacity:0;transform:translateY(32px);transition:opacity .7s ease,transform .7s ease;}.reveal.in{opacity:1;transform:translateY(0);}
.stagger>*{opacity:0;transform:translateY(24px);transition:opacity .6s ease,transform .6s ease;}
.stagger.in>*{opacity:1;transform:translateY(0);}
.stagger.in>*:nth-child(1){transition-delay:.04s}.stagger.in>*:nth-child(2){transition-delay:.08s}
.stagger.in>*:nth-child(3){transition-delay:.12s}.stagger.in>*:nth-child(4){transition-delay:.16s}
.stagger.in>*:nth-child(5){transition-delay:.20s}.stagger.in>*:nth-child(6){transition-delay:.24s}
.stagger.in>*:nth-child(7){transition-delay:.28s}.stagger.in>*:nth-child(8){transition-delay:.32s}
.stagger.in>*:nth-child(9){transition-delay:.36s}.stagger.in>*:nth-child(10){transition-delay:.40s}
.stagger.in>*:nth-child(11){transition-delay:.44s}.stagger.in>*:nth-child(12){transition-delay:.48s}
.stagger.in>*:nth-child(13){transition-delay:.52s}.stagger.in>*:nth-child(14){transition-delay:.56s}
.stagger.in>*:nth-child(15){transition-delay:.60s}.stagger.in>*:nth-child(16){transition-delay:.64s}
.stagger.in>*:nth-child(17){transition-delay:.68s}.stagger.in>*:nth-child(18){transition-delay:.72s}
.spec-card{transition:all .25s;border:1px solid var(--wc-border);}.spec-card:hover{transform:translateY(-4px);box-shadow:0 16px 36px rgba(18,59,74,.12)!important;border-color:var(--wc-green)!important;}
.spec-card-v2:hover{transform:translateY(-5px);box-shadow:0 16px 36px rgba(18,59,74,.12);border-color:var(--wc-green)!important;background:#fff!important;}
.svc-card{transition:all .28s;}.svc-card:hover{transform:translateY(-5px);}
.btn-p{display:inline-flex;align-items:center;gap:8px;background:linear-gradient(135deg,var(--wc-green),var(--wc-green-dark));color:#fff;font-family:'Inter',sans-serif;font-weight:600;font-size:15px;padding:13px 28px;border-radius:8px;border:none;cursor:pointer;box-shadow:0 4px 18px rgba(91,158,50,.40);transition:all .25s;text-decoration:none;}
.btn-p:hover{transform:translateY(-2px);box-shadow:0 8px 26px rgba(91,158,50,.50);}
@media(max-width:900px){
  .hp-grid{grid-template-columns:1fr!important;}
  .g3{grid-template-columns:1fr 1fr!important;}
  .g2-svc{grid-template-columns:1fr!important;}  /* services stack on tablet */
}
@media(max-width:600px){
  .g3{grid-template-columns:1fr!important;}
  .g2-svc{grid-template-columns:1fr!important;}
  .hp-pricing{grid-template-columns:1fr!important;}
}
`;
const W=({children,s={}})=><div style={{maxWidth:"1200px",margin:"0 auto",padding:"0 24px",...s}}>{children}</div>;
const SPEC_ICONS=["❤️","🧠","🦴","🎗️","👁️","👂","🫁","🧬","🦷","💊","👶","🌸","🧘","🧪","🧩","🔬","🏥","🩺"];
const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";
const SVC_META=[
  {ic:"🎥",c:"var(--wc-teal)",bg:"#eff8ff",bd:"#bae6fd",link:"/doctors"},
  {ic:"🏠",c:"var(--wc-green)",bg:"var(--wc-sage)",bd:"#86efac",link:"/home-healthcare"},
  {ic:"🌍",c:"#be123c",bg:"#fff1f2",bd:"#fecdd3",link:"/international-patients"},
  {ic:"🤝",c:"#b45309",bg:"#fffbeb",bd:"#fde68a",link:"/corporate-wellness"},
];
const PRICING_ICONS=["🔊","🔉","🧘","👩‍⚕️","🧪","🩹"];
// Module-level — this page has scroll-animation and async specialty-
// list loading state, same stability reasoning as the other pages.
const HEALTHCARE_PROVIDER_JSONLD = [
  breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Services", path: "/healthcare-provider" }]),
  {
    "@type": "MedicalBusiness",
    "name": "We Care 4 'all' — Doctor Consultation & Specialist Services",
    "description": "Find the best gastroenterologist, surgeons, orthopaedic, neuro, dermatologist, and dentist near you in Chennai — ethical specialists across 18+ specialties, video or in-person.",
    "url": "https://www.wecare4all.in/healthcare-provider",
    "areaServed": "Chennai, Tamil Nadu, India",
  },
];

export default function HealthcareProvider(){
  const { showModal, handleBookingClick, handleGatedNavigate, closeModal, role, navigate } = useRoleBooking();
  const { isLoggedIn } = useAuth();
  const { t } = useTranslation();
  useEffect(()=>{window.scrollTo(0,0);},[]);
  const [r1,v1]=useScrollAnimation();
  const [r2,v2]=useScrollAnimation({threshold:0.05});
  const [r3,v3]=useScrollAnimation();

  const svcTitles = Array.isArray(t("hp.core.svcTitles",{returnObjects:true})) ? t("hp.core.svcTitles",{returnObjects:true}) : [];
  const svcDescs  = Array.isArray(t("hp.core.svcDescs",{returnObjects:true}))  ? t("hp.core.svcDescs",{returnObjects:true})  : [];
  const SVCS = SVC_META.map((m,i)=>({...m, t:svcTitles[i]||"", desc:svcDescs[i]||""}));

  const [SPECS, setSpecs] = useState([]);
  const [specsLoading, setSpecsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res  = await fetch(`${API}/specialties`);
        const json = await res.json();
        const list = json.specialties || [];
        if (list.length > 0) {
          setSpecs(list.map(s => ({ ic: s.icon || "🏥", name: s.name, desc: s.description || "" })));
        } else {
          // Fallback to en.json if DB empty
          const names = Array.isArray(t("hp.specs.names",{returnObjects:true})) ? t("hp.specs.names",{returnObjects:true}) : [];
          const descs = Array.isArray(t("hp.specs.descs",{returnObjects:true})) ? t("hp.specs.descs",{returnObjects:true}) : [];
          setSpecs(SPEC_ICONS.map((ic,i) => ({ ic, name: names[i]||"", desc: descs[i]||"" })));
        }
      } catch {
        const names = Array.isArray(t("hp.specs.names",{returnObjects:true})) ? t("hp.specs.names",{returnObjects:true}) : [];
        const descs = Array.isArray(t("hp.specs.descs",{returnObjects:true})) ? t("hp.specs.descs",{returnObjects:true}) : [];
        setSpecs(SPEC_ICONS.map((ic,i) => ({ ic, name: names[i]||"", desc: descs[i]||"" })));
      } finally { setSpecsLoading(false); }
    })();
  }, []);

  const pricingSvc   = Array.isArray(t("hp.home.pricingSvc",{returnObjects:true}))   ? t("hp.home.pricingSvc",{returnObjects:true})   : [];
  const pricingDesc  = Array.isArray(t("hp.home.pricingDesc",{returnObjects:true}))  ? t("hp.home.pricingDesc",{returnObjects:true})  : [];
  const PRICING = PRICING_ICONS.map((ic,i)=>[ic, pricingSvc[i]||"", pricingDesc[i]||""]);

  const stepTitles = Array.isArray(t("hp.home.stepTitles",{returnObjects:true})) ? t("hp.home.stepTitles",{returnObjects:true}) : [];
  const stepDescs  = Array.isArray(t("hp.home.stepDescs",{returnObjects:true}))  ? t("hp.home.stepDescs",{returnObjects:true})  : [];
  const STEPS = ["01","02","03","04"].map((n,i)=>[n, stepTitles[i]||"", stepDescs[i]||""]);
  return(
    <div className="hp">
      <style>{G}</style>
      <SEO title="Best Doctors Near Me — Gastroenterologist, Surgeons, Ortho, Neuro & More in Chennai" path="/healthcare-provider"
        description="Find the best gastroenterologist, surgeons, orthopaedic, neuro, dermatologist, and dentist near you in Chennai — ethical specialists across 18+ specialties. Tele consultation and online consultation with the best doctors in Chennai and India, from cardiology to physiotherapy."
        keywords="best gastroenterologist in chennai, best gastro near me, best surgeons in chennai, best surgeons in india, best ortho near me, best neuro near me, neurologists near me, gastric centre near me, ethical doctors near me, ethical specialists in india, ethical specialists in chennai, dentist near me, best dentist in chennai, best smile clinic in chennai, dermatologist in chennai, best cosmetic care, best skin whitening, tummy tuck, hair fall treatment, acne removal, scar removal, weight loss surgery, weight loss doctor, surgery for diabetes, PCOD doctor, online consultation with specialists, online consultation in india, tele consultation"
        jsonLd={HEALTHCARE_PROVIDER_JSONLD} />
      {/* Hero */}
      <section style={{background:"linear-gradient(135deg,var(--wc-navy-deepest),var(--wc-navy) 60%,var(--wc-navy-deep))",paddingTop:"40px",position:"relative",overflow:"hidden"}}>
        <div style={{position:"absolute",inset:0,backgroundImage:"radial-gradient(rgba(255,255,255,.03) 1px,transparent 1px)",backgroundSize:"36px 36px",pointerEvents:"none"}}/>
        <W s={{padding:"52px 24px 80px"}}>
          <div style={{display:"flex",gap:"8px",alignItems:"center",marginBottom:"20px"}}>
            <Link to="/" style={{color:"rgba(255,255,255,.5)",fontSize:"13px",fontFamily:"'Inter',sans-serif"}}>{t("common.home")}</Link>
            <span style={{color:"rgba(255,255,255,.25)"}}>/</span>
            <span style={{color:"var(--wc-green-pale)",fontSize:"13px",fontFamily:"'Inter',sans-serif"}}>{t("hp.breadcrumb")}</span>
          </div>
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",fontWeight:"700",color:"var(--wc-green-pale)",letterSpacing:"2px",textTransform:"uppercase",marginBottom:"14px"}}>{t("hp.eyebrow")}</p>
          <h1 style={{fontFamily:"'Manrope',sans-serif",fontSize:"clamp(34px,5vw,58px)",fontWeight:"700",color:"#fff",lineHeight:"1.1",marginBottom:"16px"}}>
            {t("hp.title1")}<br/><span style={{color:"var(--wc-green-lighter)"}}>{t("hp.title2")}</span>
          </h1>
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"17px",color:"rgba(255,255,255,.68)",lineHeight:"1.78",maxWidth:"500px",fontWeight:"300",marginBottom:"28px"}}>
            {t("hp.subtitle")}
          </p>
          <><button onClick={handleBookingClick} className="btn-p" style={{cursor:"pointer",border:"none"}}>{t("hp.bookConsult")}</button><RoleModal show={showModal} role={role} onLogin={()=>{closeModal();navigate("/login");}} onCancel={closeModal}/></>
        </W>
        <svg viewBox="0 0 1440 60" xmlns="http://www.w3.org/2000/svg" style={{display:"block",width:"100%",marginBottom:"-2px"}}><path d="M0,44 C360,80 1080,10 1440,44 L1440,60 L0,60 Z" fill="#f0f6fc"/></svg>
      </section>
      {/* Core Services */}
      <section style={{background:"#f0f6fc",padding:"72px 0"}}>
        <W>
          <div style={{textAlign:"center",marginBottom:"44px"}}>
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",fontWeight:"700",color:"var(--wc-green)",letterSpacing:"2px",textTransform:"uppercase",marginBottom:"10px"}}>{t("hp.core.eyebrow")}</p>
            <h2 style={{fontSize:"clamp(24px,3.5vw,40px)",fontWeight:"700",color:"var(--wc-navy)",margin:0}}>{t("hp.core.heading")}</h2>
          </div>
          <div ref={r1} className={`g2-svc stagger${v1?" in":""}`} style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) minmax(0,1fr)",gap:"22px"}}>
            {SVCS.map(({ic,t:title,c,bg,bd,desc,link})=>(
              <div key={title} className="svc-card" style={{background:bg,border:`1px solid ${bd}`,borderLeft:`4px solid ${c}`,borderRadius:"14px",padding:"26px 22px",boxShadow:"0 2px 10px rgba(18,59,74,.05)",minWidth:0,overflow:"hidden"}}>
                <div style={{display:"flex",alignItems:"center",gap:"11px",marginBottom:"12px",minWidth:0}}>
                  <div style={{width:"46px",height:"46px",background:`${c}14`,borderRadius:"11px",display:"flex",alignItems:"center",justifyContent:"center",fontSize:"20px",flexShrink:0}}>{ic}</div>
                  <h3 style={{fontSize:"19px",fontWeight:"700",color:"var(--wc-navy)",margin:0,minWidth:0,overflowWrap:"break-word",wordBreak:"break-word"}}>{title}</h3>
                </div>
                <p style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",color:"var(--wc-muted)",lineHeight:"1.72",margin:"0 0 14px",fontWeight:"300",overflowWrap:"break-word",wordBreak:"break-word"}}>{desc}</p>
                {/* Corporate Wellness (/corporate-wellness) is a public
                    lead-gen page — it isn't behind ProtectedRoute in
                    App.jsx and just shows an enquiry form, so it shouldn't
                    force a login the way the actual booking flows
                    (doctors, home-healthcare, international-patients) do.
                    Route it as a plain navigation instead of through the
                    login-gated handler. */}
                <button
                  onClick={(e)=>{
                    if (link === "/corporate-wellness") { e.preventDefault(); navigate(link); return; }
                    handleGatedNavigate(e,link);
                  }}
                  style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",fontWeight:"600",color:c,background:"none",border:"none",cursor:"pointer",padding:0}}>{t("hp.bookNow")}</button>
              </div>
            ))}
          </div>
        </W>
      </section>
      {/* Featured hospital partners — reuses the same live partner-hospitals
          data as Home's marquee and Our Hospitals, sits right before the
          Partner CTA since a visitor reading Services is already thinking
          about hospitals.
          Gated to match /our-hospitals (App.jsx ProtectedRoute role=
          ["patient","hospital","admin"]) — the full hospital list page was
          already login-only, but this embedded teaser of the same data
          was public, so an anonymous visitor could see hospital partner
          details here that the dedicated page wouldn't show them without
          logging in first. Now hidden entirely for anonymous visitors;
          shown for any logged-in role, including admin. */}
      {isLoggedIn && <HospitalCarousel/>}
      {/* "For Hospitals — Partner With We Care 4 'all'" banner removed
          (Aug 2026 client request: "Remove this from Services ->
          Healthcare seekers") — this page is under the patient-facing
          Healthcare Seeker > Services menu (see Navbar.jsx
          PATIENT_GROUP_LINKS), so hospital-partner content doesn't
          belong here; it already lives on HospitalConsultancy.jsx and
          PartnerWithUs.jsx for that audience. */}
      {/* Specialties */}
      <section style={{background:"#fff",padding:"72px 0"}}>
        <W>
          <div style={{textAlign:"center",marginBottom:"44px"}}>
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",fontWeight:"700",color:"var(--wc-green)",letterSpacing:"2px",textTransform:"uppercase",marginBottom:"10px"}}>{t("hp.specs.eyebrow")}</p>
            <h2 style={{fontSize:"clamp(24px,3.5vw,40px)",fontWeight:"700",color:"var(--wc-navy)",margin:"0 0 10px"}}>{t("hp.specs.heading")}</h2>
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"15px",color:"var(--wc-muted)",maxWidth:"460px",margin:"0 auto",fontWeight:"300"}}>{t("hp.specs.sub")}</p>
          </div>
          {/* Redesigned (Aug 2026 client request: "make the ui best" +
              illustrated icon set) — was a 3-column left-aligned text
              card with a tiny 20px icon; now a centered "icon badge +
              name + Consult Now" card (same pattern the client showed
              us from a competitor reference), using the illustrated
              SVGs via resolveSpecialtyIcon() with the emoji as an
              automatic fallback for any specialty that doesn't have
              one yet. Responsive auto-fit grid (min(150px,100%)) so it
              doesn't force 3 columns on narrow phones — same overflow
              fix already applied elsewhere on this site. */}
          <div ref={r2} className={`stagger${v2?" in":""}`}
            style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(min(160px,100%),1fr))",gap:"18px"}}>
            {SPECS.map(({ic,name,desc})=>(
              <Link key={name} to={`/doctors?specialization=${encodeURIComponent(name)}`}
                className="spec-card-v2" style={{textDecoration:"none",textAlign:"center",
                  background:"var(--wc-warm-white)",border:"1px solid var(--wc-border)",
                  borderRadius:"16px",padding:"22px 14px",display:"flex",flexDirection:"column",
                  alignItems:"center",transition:"all .22s ease"}}>
                <div style={{width:"64px",height:"64px",marginBottom:"12px",flexShrink:0}}>
                  <SpecialtyIcon icon={resolveSpecialtyIcon(name, ic)} size={64}/>
                </div>
                <h3 style={{fontFamily:"'Inter',sans-serif",fontSize:"13.5px",fontWeight:"700",
                  color:"var(--wc-navy)",margin:"0 0 4px",lineHeight:"1.3"}}>{name}</h3>
                <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",color:"#6b7688",
                  lineHeight:"1.5",margin:"0 0 10px",fontWeight:"300"}}>{desc}</p>
                <span style={{marginTop:"auto",fontFamily:"'Inter',sans-serif",fontSize:"12px",
                  fontWeight:"700",color:"var(--wc-green)",letterSpacing:".3px"}}>
                  {t("hp.specs.consultNow","CONSULT NOW")}
                </span>
              </Link>
            ))}
          </div>
          <div style={{textAlign:"center",marginTop:"36px"}}>
            <button onClick={handleBookingClick} className="btn-p" style={{cursor:"pointer",border:"none"}}>{t("hp.bookAnySpecialty")}</button>
            <div style={{marginTop:"12px"}}>
              <a href="/second-opinion" style={{fontFamily:"'Inter',sans-serif",fontWeight:"700",color:"var(--wc-green)"}}>Need a second opinion? Upload your reports →</a>
            </div>
          </div>
        </W>
      </section>
      {/* Home Healthcare detail */}
      <section style={{background:"linear-gradient(135deg,var(--wc-navy),var(--wc-navy-mid))",padding:"88px 0"}}>
        <W>
          <div style={{textAlign:"center",maxWidth:"640px",margin:"0 auto 48px"}}>
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",fontWeight:"700",color:"var(--wc-green-pale)",letterSpacing:"2px",textTransform:"uppercase",marginBottom:"14px"}}>{t("hp.home.eyebrow")}</p>
            <h2 style={{fontSize:"clamp(26px,3.8vw,42px)",fontWeight:"700",color:"#fff",margin:"0 0 16px",lineHeight:1.2}}>{t("hp.home.heading")}</h2>
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"15.5px",color:"rgba(255,255,255,.68)",lineHeight:"1.78",fontWeight:"300"}}>{t("hp.home.subtitle")}</p>
          </div>

          <div ref={r3} className={`reveal${v3?" in":""}`}
            style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(230px,100%),1fr))",gap:"16px",marginBottom:"56px"}}>
            {PRICING.map(([ic,svc,desc])=>(
              <div key={svc}
                style={{padding:"22px 20px",background:"rgba(255,255,255,.05)",
                  border:"1px solid rgba(255,255,255,.1)",borderRadius:"16px",
                  transition:"all .2s",cursor:"default"}}
                onMouseEnter={e=>{e.currentTarget.style.background="rgba(255,255,255,.09)";e.currentTarget.style.borderColor="rgba(52,211,153,.4)";e.currentTarget.style.transform="translateY(-3px)";}}
                onMouseLeave={e=>{e.currentTarget.style.background="rgba(255,255,255,.05)";e.currentTarget.style.borderColor="rgba(255,255,255,.1)";e.currentTarget.style.transform="translateY(0)";}}>
                <div style={{width:"48px",height:"48px",background:"rgba(52,211,153,.15)",
                  border:"1px solid rgba(52,211,153,.3)",borderRadius:"12px",
                  display:"flex",alignItems:"center",justifyContent:"center",
                  fontSize:"22px",marginBottom:"14px"}}>{ic}</div>
                <h3 style={{fontFamily:"'Inter',sans-serif",fontSize:"15.5px",fontWeight:"700",
                  color:"#fff",margin:"0 0 7px"}}>{svc}</h3>
                <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",
                  color:"rgba(255,255,255,.5)",lineHeight:"1.6",margin:0,fontWeight:"300"}}>{desc}</p>
              </div>
            ))}
          </div>

          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(220px,100%),1fr))",gap:"18px",marginBottom:"40px"}}>
            {STEPS.map(([n,title,d])=>(
              <div key={n} style={{padding:"22px 18px",background:"rgba(255,255,255,.05)",
                border:"1px solid rgba(255,255,255,.08)",borderRadius:"14px"}}>
                <span style={{fontFamily:"'Manrope',sans-serif",fontSize:"30px",
                  fontWeight:"700",color:"var(--wc-green-lighter)",display:"block",marginBottom:"8px",lineHeight:1}}>{n}</span>
                <p style={{fontFamily:"'Inter',sans-serif",fontWeight:"700",color:"#fff",
                  fontSize:"14.5px",margin:"0 0 6px"}}>{title}</p>
                <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",
                  color:"rgba(255,255,255,.55)",lineHeight:"1.68",margin:0,fontWeight:"300"}}>{d}</p>
              </div>
            ))}
          </div>

          <div style={{textAlign:"center"}}>
            <button onClick={(e)=>handleGatedNavigate(e,"/home-healthcare")}
              style={{background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",color:"#fff",
                fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"15px",
                padding:"15px 40px",borderRadius:"10px",border:"none",cursor:"pointer",
                boxShadow:"0 8px 24px rgba(91,158,50,.35)"}}>
              {t("hp.bookHomeHealthcare")} →
            </button>
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",
              color:"rgba(255,255,255,.45)",marginTop:"12px"}}>
              See live pricing and book your slot on the next page
            </p>
          </div>
        </W>
      </section>
      <section style={{ padding: "48px 16px 64px", background: "#f0f6fc" }}>
        <div style={{ maxWidth: "720px", margin: "0 auto" }}>
          <QuickEnquiryForm
            subject="Services Page Assistance"
            heading="Not sure which service you need?"
            sub="Tell us what you are looking for. Our team will guide you to the right specialist or home-care option."
            cta="Find the Right Service"
          />
        </div>
      </section>
    </div>
  );
}
