import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import IsoBadge, { EuroCertLink, CertMeta, VerifyLine } from "./IsoBadge";
import { EURO_CERT } from "../config/certificates";
// public: true  → accessible without login, matches an actual public route
// public: false → requires login; ProtectedRoute (role) decides the rest
//                  once there, this just gets the person to /login

// A "Hospital Consultancy" visitor is either a real hospital-portal login
// (role === "hospital") or a patient-role account that signed up through
// the hospital intent flow (see Home.jsx Hero / Navbar.jsx for the same
// check) — either way they shouldn't see the patient-facing Blog link.
function isHospitalPortal(role) {
  if (role === "hospital") return true;
  if (role === "patient" && typeof window !== "undefined" &&
      localStorage.getItem("wc4a_login_portal") === "hospital") return true;
  return false;
}

function buildCols(hospitalPortal, isAdmin) {
  // About Us is now restricted to Admin and Hospital Consultancy only —
  // not shown to regular patients, doctors, or logged-out visitors (see
  // AboutRouteGuard.jsx, which enforces this at the route level; this
  // just keeps the footer link from pointing somewhere the person would
  // immediately get redirected away from).
  const showAbout = hospitalPortal || isAdmin;
  return [
    { title:"Services", links:[
      // Aug 2026 (client request): booking no longer requires login.
      {to:"/doctors",             label:"Video Consultation",     public:true },
      {to:"/second-opinion",      label:"Second Opinion",         public:true },
      {to:"/physiotherapists",    label:"Physiotherapy & Rehabilitation", public:true },
      {to:"/lose-weight",         label:"Weight Management",      public:true },
      // Fixed (Aug 2026): this used to send a logged-out visitor to
      // /login?portal=healthcare instead of the actual page —
      // /healthcare-consultancy has been a plain public route (no
      // ProtectedRoute wrapper) since it was split out of the homepage,
      // so there was never a reason to route through login at all.
      {to:"/healthcare-consultancy", label:"Healthcare Consultancy", public:true },
      // Fixed (Aug 2026): flagged public:false (login required) here,
      // but App.jsx's own comment on this route confirms a client
      // decision made /hospital-consultancy fully public — no form or
      // login-dependent content on the page. This flag was just stale,
      // sending first-time hospital visitors to a login wall before a
      // page they never needed to log in for.
      {to:"/hospital-consultancy", label:"Hospital Consultancy",   public:true },
      {to:"/partner-with-us",     label:"Hospital Partnership",   public:true },
      {to:"/international-patients", label:"International Patients", public:false},
      {to:"/corporate-wellness",  label:"Corporate Health",       public:true },
      {to:"/residential-healthcare", label:"Community Health Centre", public:true },
    ]},
    { title:"Company", links:[
      ...(showAbout ? [{to:"/about", label:"About Us", public:true}] : []),
      ...(!hospitalPortal ? [{to:"/blog", label:"Blog", public:false}] : []),
      {to:"/partner-with-us",label:"Partner With Us",public:true },
      {to:"/contact",        label:"Contact Us",     public:true },
    ]},
    // Partner-portal entry points — these previously had NO link anywhere
    // on a public page (only reachable by typing the URL directly or
    // via the /login staff dropdown), which meant a pharmacy/lab owner
    // or a company employee genuinely had no way to discover their
    // signup/login page from the site itself.
    { title:"Partner Portals", links:[
      {to:"/pharmacy/signup",        label:"Pharmacy — Sign Up",  public:true},
      {to:"/login?staff=pharmacy",   label:"Pharmacy — Log In",   public:true},
      {to:"/lab/signup",             label:"Lab Center — Sign Up",public:true},
      {to:"/login?staff=lab",        label:"Lab Center — Log In", public:true},
      {to:"/company/login",          label:"Company — Log In",    public:true},
      {to:"/company/employee-login", label:"Employee — Log In",   public:true},
    ]},
    { title:"Legal", links:[
      {to:"/terms",   label:"Terms & Conditions", public:true },
      {to:"/privacy", label:"Privacy Policy",     public:true },
      {to:"/data-request", label:"Data Request & Grievance Officer", public:true },
      {to:"/rights",  label:"Patient Rights & Responsibilities",     public:true },
      {to:"/contact", label:"Feedback",           public:true },
    ]},
  ];
}


// Smart footer link — respects real route protection (see App.jsx)
function FooterLink({ to, label, public: isPublic }) {
  const { isLoggedIn } = useAuth();
  const navigate = useNavigate();

  const handleClick = (e) => {
    if (isPublic) { navigate(to); return; }
    if (!isLoggedIn) { e.preventDefault(); navigate(`/login?redirect=${encodeURIComponent(to)}`); return; }
    // Logged in — let the route's own ProtectedRoute (role/portal_type)
    // decide; it already redirects to "/" on a genuine mismatch.
    navigate(to);
  };

  return (
    <Link to={to} className="ft-link" onClick={handleClick}>
      <span style={{color:"rgba(52,211,153,.4)",fontSize:"10px"}}>▸</span>{label}
    </Link>
  );
}

const CSS = `
.ft{background:var(--wc-navy-deepest);font-family:'Inter',sans-serif;}
.ft *{box-sizing:border-box;}
.ft-link{color:rgba(255,255,255,.52);font-size:13px;text-decoration:none;display:flex;align-items:center;gap:6px;transition:color .2s;}
.ft-link:hover{color:var(--wc-green-lighter);}
.ft-social{width:34px;height:34px;border-radius:8px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.10);display:flex;align-items:center;justify-content:center;color:rgba(255,255,255,.55);font-size:11px;font-weight:700;text-decoration:none;transition:all .2s;}
.ft-social:hover{background:rgba(52,211,153,.15);border-color:var(--wc-green-lighter);color:var(--wc-green-lighter);}
@media(max-width:1100px){.ft-grid{grid-template-columns:1.4fr 1fr 1fr!important;}}
@media(max-width:700px){.ft-grid{grid-template-columns:1fr 1fr!important;}}
@media(max-width:540px){.ft-grid{grid-template-columns:1fr!important;}.ft-bottom{flex-direction:column!important;text-align:center;}}
`;
// Client feedback (Aug 2026): "when we dont have youtube... let it say
// coming soon" — the channel exists but has no videos uploaded yet, so
// instead of sending visitors to an empty-looking external page, the
// icon shows a small "Coming Soon" toast. Flip this to true the day the
// first video goes live on the channel to restore the normal outbound link.
const YOUTUBE_HAS_VIDEOS = false;

export default function Footer() {
  const yr = new Date().getFullYear();
  const { role } = useAuth();
  const COLS = buildCols(isHospitalPortal(role), role === "admin");
  const [toast, setToast] = useState(null);
  const showComingSoon = (label) => {
    setToast(`${label} — Coming Soon`);
    setTimeout(() => setToast(null), 2200);
  };
  return (
    <footer className="ft">
      <style>{CSS}</style>
      {toast && (
        <div style={{
          position:"fixed", bottom:"24px", left:"50%", transform:"translateX(-50%)",
          background:"var(--wc-navy)", color:"#fff", padding:"10px 18px", borderRadius:"999px",
          fontFamily:"'Inter',sans-serif", fontSize:"13px", fontWeight:"600",
          boxShadow:"0 8px 24px rgba(0,0,0,.25)", zIndex:9999,
        }}>{toast}</div>
      )}
      <div style={{maxWidth:"1200px",margin:"0 auto",padding:"52px 24px 36px"}}>
        <div className="ft-grid" style={{display:"grid",gridTemplateColumns:"1.4fr 1fr 1fr 1fr 1fr",gap:"36px"}}>
          {/* Brand */}
          <div>
            <Link to="/" style={{display:"inline-flex",alignItems:"center",gap:"10px",textDecoration:"none",marginBottom:"16px"}}>
              <img loading="lazy" width="34" height="34" src="/assets/img/logo/final.webp" alt="We Care 4 All" style={{height:"34px",width:"auto"}} onError={e=>{e.target.style.display="none";}}/>
              <span style={{fontFamily:"'Manrope',sans-serif",fontSize:"18px",fontWeight:"700",color:"#fff"}}>
                We Care 4 <span style={{color:"var(--wc-green-lighter)"}}>'all'</span>
              </span>
            </Link>
            <p style={{fontSize:"13px",color:"rgba(255,255,255,.50)",lineHeight:"1.78",maxWidth:"250px",fontWeight:"300",marginBottom:"20px"}}>
              A trusted healthcare consultancy connecting patients with verified specialists, partner hospitals and home healthcare services across India.
            </p>
            <div style={{display:"flex",flexDirection:"column",gap:"9px",marginBottom:"20px"}}>
              {[["📞","+91 90257 86467","tel:+919025786467"],["✉️","query@wecare4all.in","mailto:query@wecare4all.in"],["📍","Blk K, No.31, Kanchi Colony, T.Nagar, Chennai 600017",null]].map(([ic,txt,href])=>(
                <div key={txt} style={{display:"flex",alignItems:"center",gap:"9px"}}>
                  <span style={{fontSize:"13px",width:"18px",flexShrink:0}}>{ic}</span>
                  {href
                    ? <a href={href} className="ft-link">{txt}</a>
                    : <span style={{color:"rgba(255,255,255,.50)",fontSize:"13px"}}>{txt}</span>
                  }
                </div>
              ))}
            </div>
            <div style={{display:"flex",gap:"7px"}}>
              <a href="https://www.whatsapp.com/channel/0029VaA5EpiLSmbiUlUFYj02"
                target="_blank" rel="noopener noreferrer"
                aria-label="WhatsApp" className="ft-social"
                title="WhatsApp Channel">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                  <path d="M12 0C5.373 0 0 5.373 0 12c0 2.125.553 4.122 1.522 5.855L.057 23.882l6.197-1.624A11.93 11.93 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.8 9.8 0 0 1-5.002-1.368l-.358-.213-3.718.975.993-3.617-.234-.371A9.78 9.78 0 0 1 2.182 12C2.182 6.573 6.573 2.182 12 2.182S21.818 6.573 21.818 12 17.427 21.818 12 21.818z"/>
                </svg>
              </a>
              <a href="https://www.facebook.com/chennaihomehealth?mibextid=ZbWKwL"
                target="_blank" rel="noopener noreferrer"
                aria-label="Facebook" className="ft-social"
                title="Facebook">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
              </a>
              {YOUTUBE_HAS_VIDEOS ? (
                <a href="https://www.youtube.com/@wecare4all2009"
                  target="_blank" rel="noopener noreferrer"
                  aria-label="YouTube" className="ft-social"
                  title="YouTube">
                  <svg width="16" height="12" viewBox="0 0 24 17" fill="currentColor">
                    <path d="M23.495 2.205a3.02 3.02 0 0 0-2.122-2.136C19.505 0 12 0 12 0S4.495 0 2.627.069a3.02 3.02 0 0 0-2.122 2.136C0 4.069 0 8.507 0 8.507s0 4.438.505 6.302a3.02 3.02 0 0 0 2.122 2.136C4.495 17 12 17 12 17s7.505 0 9.373-.054a3.02 3.02 0 0 0 2.122-2.137C24 12.945 24 8.507 24 8.507s0-4.438-.505-6.302zM9.545 12.143V4.87l6.273 3.637-6.273 3.636z"/>
                  </svg>
                </a>
              ) : (
                <button type="button" onClick={() => showComingSoon("YouTube")}
                  aria-label="YouTube — Coming Soon" className="ft-social"
                  title="YouTube — Coming Soon"
                  style={{ border:"none", cursor:"pointer" }}>
                  <svg width="16" height="12" viewBox="0 0 24 17" fill="currentColor">
                    <path d="M23.495 2.205a3.02 3.02 0 0 0-2.122-2.136C19.505 0 12 0 12 0S4.495 0 2.627.069a3.02 3.02 0 0 0-2.122 2.136C0 4.069 0 8.507 0 8.507s0 4.438.505 6.302a3.02 3.02 0 0 0 2.122 2.136C4.495 17 12 17 12 17s7.505 0 9.373-.054a3.02 3.02 0 0 0 2.122-2.137C24 12.945 24 8.507 24 8.507s0-4.438-.505-6.302zM9.545 12.143V4.87l6.273 3.637-6.273 3.636z"/>
                  </svg>
                </button>
              )}
            </div>
          </div>
          {/* Link columns */}
          {COLS.map(({title,links})=>(
            <div key={title}>
              <p style={{fontSize:"11px",fontWeight:"700",color:"var(--wc-green-lighter)",letterSpacing:"1.5px",textTransform:"uppercase",marginBottom:"16px"}}>{title}</p>
              <div style={{display:"flex",flexDirection:"column",gap:"10px"}}>
                {links.map(({to,label,public:pub})=>(
                  <FooterLink key={label} to={to} label={label} public={pub} />
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Trust bar */}
        <div style={{margin:"36px 0 0",padding:"22px 24px",background:"rgba(255,255,255,.04)",border:"1px solid rgba(255,255,255,.07)",borderRadius:"14px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"18px"}}>
          <div style={{display:"flex",alignItems:"center",gap:"14px"}}>
            {/* Euro Cert logo — place euro_cert.png in /public/assets/img/logo/ */}
            <div style={{width:"64px",height:"64px",background:"#fff",borderRadius:"10px",display:"flex",alignItems:"center",justifyContent:"center",overflow:"hidden",flexShrink:0,padding:"4px",boxShadow:"0 2px 12px rgba(255,255,255,.12)"}}>
              <img loading="lazy" src="/assets/img/logo/euro_cert.png"
                alt="Euro Cert"
                style={{width:"56px",height:"56px",objectFit:"contain"}}
                onError={e=>{
                  /* fallback to jpeg */
                  e.target.src="/assets/img/logo/euro_logo.webp";
                  e.target.onerror=ex=>{ex.target.parentElement.innerHTML=`<span style="font-size:10px;font-weight:800;color:var(--wc-navy);text-align:center;line-height:1.3">EURO<br/>CERT</span>`;};
                }}/>
            </div>
            <div>
              <p style={{color:"#fff",fontSize:"13px",fontWeight:"700",margin:0}}>Euro Cert International Certified</p>
              <p style={{color:"var(--wc-green-lighter)",fontSize:"12px",margin:"2px 0 0"}}>✓ {EURO_CERT.descriptor} — Verified Annually</p>
              <CertMeta cert={EURO_CERT} />
              <VerifyLine cert={EURO_CERT} />
              <EuroCertLink style={{display:"inline-block",marginTop:"4px",background:"none",border:"none",padding:0,cursor:"pointer",color:"#fff",fontSize:"12px",fontWeight:600,textDecoration:"underline",fontFamily:"inherit"}} />
            </div>
          </div>
          <IsoBadge variant="footer" />
          <div style={{display:"flex",gap:"20px",flexWrap:"wrap"}}>
            {["🔒 Secure & Encrypted","👨‍⚕️ Verified Doctors","🏥 Accredited Partners","💬 Immediate Help"].map(b=>(
              <span key={b} style={{fontSize:"12px",color:"rgba(255,255,255,.50)"}}>{b}</span>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div style={{borderTop:"1px solid rgba(255,255,255,.07)"}}>
        <div className="ft-bottom" style={{maxWidth:"1200px",margin:"0 auto",padding:"16px 24px",display:"flex",alignItems:"center",justifyContent:"space-between",gap:"10px"}}>
          <p style={{fontSize:"12px",color:"rgba(255,255,255,.32)"}}>© {yr} We Care 4 'all' · All Rights Reserved · Chennai, India</p>
          <p style={{fontSize:"12px",color:"rgba(255,255,255,.22)"}}>Medical advice on this platform does not replace in-person clinical consultation.</p>
        </div>
      </div>
    </footer>
  );
}
