/**
 * HospitalProfile.jsx — /our-hospitals/:id
 * Full Apollo-style hospital profile page with:
 * - Hero banner/photo
 * - Stats bar (beds, ICU, doctors, nurses, year est.)
 * - Tabs: About | Specialties | Infrastructure | Gallery | Videos
 * - Banners carousel (Growth+)
 * - Doctor interview videos (Strategic)
 * - Insurance & international info
 */
import { useEffect, useState, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import SEO from "../../components/SEO";
import HospitalLogo from "../../components/HospitalLogo";
import BannerSlider from "../../components/BannerSlider";
import VideoCard from "../../components/VideoCard";
import { resolveSpecialtyIcon } from "../../utils/specialtyIcon";
import { safeHttpUrl } from "../../utils/safeHttpUrl";
import { isRosterTier, normalizeHospitalDoctors } from "../../utils/hospitalDoctors";

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

const CSS = `
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes fadeIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
.hp-wrap *{box-sizing:border-box;font-family:'Inter',sans-serif;}
.hp-tab{padding:12px 24px;border:none;background:transparent;cursor:pointer;
  font-family:'Inter',sans-serif;font-weight:600;font-size:14px;color:var(--wc-muted);
  border-bottom:3px solid transparent;transition:all .2s;white-space:nowrap;}
.hp-tab.on{color:var(--wc-green);border-bottom-color:var(--wc-green);}
.hp-tab:hover:not(.on){color:var(--wc-navy);}
.hp-chip{display:inline-flex;align-items:center;padding:5px 13px;border-radius:50px;
  font-size:12px;font-weight:600;font-family:'Inter',sans-serif;}
.hp-card{animation:fadeIn .4s ease both;}
.hp-section{padding:32px 0;border-bottom:1px solid #f1f5f9;}
.hp-section:last-child{border-bottom:none;}
`;

/* ── Stat Box ── */
function StatBox({ val, label, color="var(--wc-navy)" }) {
  if (!val && val !== 0) return null;
  return (
    <div style={{textAlign:"center",padding:"16px 8px",flex:1}}>
      <p style={{fontFamily:"'Manrope',sans-serif",fontSize:"28px",fontWeight:"700",
        color,margin:0,lineHeight:1}}>{val}</p>
      <p style={{fontFamily:"'Inter',sans-serif",fontSize:"10px",fontWeight:"600",
        color:"#6b7688",margin:"4px 0 0",textTransform:"uppercase",letterSpacing:"0.8px"}}>
        {label}
      </p>
    </div>
  );
}

export default function HospitalProfile() {
  const { id }     = useParams();
  const navigate   = useNavigate();
  const [h, setH]  = useState(null);
  const [err, setErr] = useState(null);
  const [tab, setTab] = useState("about");

  useEffect(() => {
    window.scrollTo(0, 0);
    (async () => {
      try {
        let res  = await fetch(`${API}/empanelment/partner-hospitals/${id}`, { cache: "no-store" });
        if (!res.ok) {
          res = await fetch(`${API}/empanelment/partner-hospitals/${id}`, { cache: "no-store" });
        }
        if (!res.ok) { setErr(res.status === 404 ? "Hospital not found" : "Failed to load hospital details"); return; }
        const json = await res.json();
        setH(json);
        document.title = `${json.hospital_name} — We Care 4 'all'`;
      } catch { setErr("Failed to load hospital details"); }
    })();
  }, [id]);

  // Fixed (Aug 2026 — "/our-hospitals/{id} showing error page", the
  // THIRD, separate bug behind this same symptom — after the missing
  // useTranslation() on the list page and the backend 500 on this
  // endpoint, both already fixed): this useMemo used to sit below the
  // two early `return`s further down (if (err) return...; if (!h)
  // return...;). React requires the exact same hooks, in the exact
  // same order, on every render of a given component instance. On the
  // very first render h is still null, so the component returned
  // early and never reached this useMemo at all; once the fetch
  // resolved and h was set, the SAME component instance re-rendered,
  // now falling through both early returns and calling this useMemo
  // for the first time — one more hook than the previous render. React
  // throws immediately on that mismatch ("Rendered more hooks than
  // during the previous render"), with no local catch for it, so it
  // hit the app's top-level error boundary. This is a structural bug
  // that would break EVERY hospital's detail page, every time, on the
  // very first successful load — not something dependent on which
  // hospital or what data came back, which is why it kept happening
  // even after the earlier backend fix. Moved above both early
  // returns so it's called unconditionally on every render, and
  // guarded internally for h still being null.
  const isStrat  = h?.tier === "strategic";
  const isGrowth = h?.tier === "growth" || isStrat;
  const photo    = h?.photos?.[0] || null;
  const specs    = h?.specialties || [];
  const doctors  = isRosterTier(h?.tier) ? normalizeHospitalDoctors(h?.key_specialists) : [];
  const hospitalJsonLd = useMemo(() => {
    if (!h) return null;
    return {
      "@type": "Hospital",
      "name": h.hospital_name,
      "description": h.about_hospital || `${h.hospital_name} — verified partner hospital, part of We Care 4 'all''s network.`,
      "url": `https://www.wecare4all.in/our-hospitals/${id}`,
      ...(photo ? { "image": photo } : {}),
      ...(h.city ? { "address": {
        "@type": "PostalAddress",
        "addressLocality": h.city,
        "addressRegion": h.state,
        "addressCountry": "IN",
      }} : {}),
      ...(h.bed_count ? { "numberOfBeds": h.bed_count } : {}),
      ...(specs.length > 0 ? { "medicalSpecialty": specs.map(s => s.name || s) } : {}),
    };
  }, [h, photo, specs, id]);

  if (err) return (
    <div style={{minHeight:"60vh",display:"flex",flexDirection:"column",
      alignItems:"center",justifyContent:"center",gap:"16px"}}>
      <div style={{fontSize:"48px"}}>🏥</div>
      <h2 style={{fontFamily:"'Manrope',sans-serif",fontSize:"28px",color:"var(--wc-navy)",margin:0}}>{err}</h2>
      <button onClick={()=>navigate("/our-hospitals")}
        style={{padding:"10px 24px",borderRadius:"9px",background:"var(--wc-green)",color:"#fff",
          border:"none",cursor:"pointer",fontFamily:"'Inter',sans-serif",fontWeight:"700"}}>
        ← Back to Hospitals
      </button>
    </div>
  );

  if (!h) return (
    <div style={{minHeight:"60vh",display:"flex",alignItems:"center",justifyContent:"center"}}>
      <style>{CSS}</style>
      <div style={{width:"40px",height:"40px",border:"3px solid var(--wc-border)",
        borderTop:"3px solid var(--wc-green)",borderRadius:"50%",animation:"spin .8s linear infinite"}}/>
    </div>
  );

  const banners  = h.banners || [];
  const videos   = h.videos || [];
  const interviews = h.doctor_interviews || [];
  const accrs    = h.accreditations || [];
  const infra    = Array.isArray(h.infrastructure) ? h.infrastructure
                   : typeof h.infrastructure === "object" && h.infrastructure
                     ? Object.keys(h.infrastructure).filter(k=>h.infrastructure[k])
                     : [];

  // Nov 2026: partnership tier is never shown to visitors (admin dashboard only).
  const tierLabel = "Partner Hospital";
  const tierBg    = isStrat ? "linear-gradient(135deg,#1d4ed8,#3b82f6)"
                             : isGrowth ? "linear-gradient(135deg,var(--wc-green),var(--wc-green-light))"
                             : "linear-gradient(135deg,var(--wc-muted),#6b7688)";

  const hasStats  = h.bed_count || h.icu_beds || h.doctors_count || h.nurses_count || h.year_established;
  const hasBanners = banners.length > 0;
  const hasVideos  = videos.length > 0 || interviews.length > 0;
  const hasGallery = (h.photos || []).length > 1;

  const tabs = [
    { id:"about",        label:"About"              },
    ...(doctors.length > 0 ? [{ id:"doctors", label:`Doctors (${doctors.length})` }] : []),
    ...(specs.length > 0 ? [{ id:"specialties", label:`Specialties (${specs.length})` }] : []),
    ...(infra.length > 0 ? [{ id:"infra",       label:"Infrastructure"               }] : []),
    ...(hasBanners       ? [{ id:"banners",     label:"Promotions"                   }] : []),
    ...(hasGallery       ? [{ id:"gallery",     label:`Gallery (${(h.photos||[]).length})` }] : []),
    ...(hasVideos        ? [{ id:"videos",      label:"Videos"                       }] : []),
  ];


  return (
    <div className="hp-wrap" style={{background:"#f8faff",minHeight:"100vh"}}>
      <style>{CSS}</style>
      <SEO title={h.hospital_name} path={`/our-hospitals/${id}`}
        description={h.about_hospital || `${h.hospital_name} — verified partner hospital in ${h.city}, ${h.state}.`}
        jsonLd={hospitalJsonLd}
      />

      {/* ── HERO ── */}
      <div style={{
        height:"320px",position:"relative",overflow:"hidden",
        // Fixed (Aug 2026 — "hospital photo and banner not showing
        // fully"): background:`url(${photo}) center/cover` was cropping
        // the hospital's photo to fill this fixed-height hero (cutting
        // off the top/bottom of the building, signage, etc — visible
        // uncropped in the hospital's own dashboard preview). Layering
        // the photo at backgroundSize:"contain" over the tier gradient
        // as a second background layer shows the whole photo,
        // letterboxed on the gradient instead of a plain crop.
        backgroundImage: photo ? `url(${photo}), ${tierBg}` : tierBg,
        backgroundSize: photo ? "contain, cover" : undefined,
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}>
        <div style={{position:"absolute",inset:0,
          background:"linear-gradient(180deg,rgba(0,0,0,.1) 0%,rgba(0,0,0,.7) 100%)"}}/>

        {/* Back button */}
        <button onClick={()=>navigate("/our-hospitals")}
          style={{position:"absolute",top:"20px",left:"20px",
            background:"rgba(255,255,255,.15)",backdropFilter:"blur(8px)",
            border:"1px solid rgba(255,255,255,.25)",color:"#fff",padding:"8px 16px",
            borderRadius:"50px",cursor:"pointer",fontFamily:"'Inter',sans-serif",
            fontWeight:"600",fontSize:"13px",display:"flex",alignItems:"center",gap:"6px"}}>
          ← Our Hospitals
        </button>

        {/* Tier badge */}
        <div style={{position:"absolute",top:"20px",right:"20px",
          background:tierBg,color:"#fff",padding:"5px 16px",borderRadius:"50px",
          fontFamily:"'Inter',sans-serif",fontSize:"11px",fontWeight:"700",
          letterSpacing:"0.4px"}}>
          {tierLabel}
        </div>

        {/* Accreditations */}
        {accrs.length > 0 && (
          <div style={{position:"absolute",bottom:"80px",right:"20px",
            display:"flex",gap:"6px",flexWrap:"wrap",justifyContent:"flex-end"}}>
            {accrs.slice(0,3).map((a,i)=>(
              <span key={i} style={{background:"rgba(255,255,255,.92)",color:"#1d4ed8",
                fontFamily:"'Inter',sans-serif",fontSize:"10px",fontWeight:"700",
                padding:"3px 10px",borderRadius:"6px"}}>✓ {a}</span>
            ))}
          </div>
        )}

        {/* Name + location — logo badge (Sep 2026: hospital's actual
            uploaded logo, shown professionally on the profile hero
            instead of nowhere). */}
        <div style={{position:"absolute",bottom:"24px",left:"24px",right:"24px",
          display:"flex",alignItems:"center",gap:"16px"}}>
          <HospitalLogo logoUrl={h.logo_url} name={h.hospital_name} size={72} rounded={16}
            style={{border:"2.5px solid rgba(255,255,255,.9)"}} />
          <div style={{minWidth:0}}>
          <h1 style={{fontFamily:"'Manrope',sans-serif",
            fontSize:"clamp(24px,4vw,40px)",fontWeight:"700",color:"#fff",
            margin:"0 0 6px",textShadow:"0 2px 8px rgba(0,0,0,.4)"}}>
            {h.hospital_name}
          </h1>
          <div style={{display:"flex",alignItems:"center",gap:"16px",flexWrap:"wrap"}}>
            <span style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",
              color:"rgba(255,255,255,.85)"}}>
              📍 {[h.city,h.state].filter(Boolean).join(", ")}
            </span>
            {h.hospital_type && (
              <span style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",
                color:"rgba(255,255,255,.7)"}}>· {h.hospital_type}</span>
            )}
            {h.year_established && (
              <span style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",
                color:"rgba(255,255,255,.7)"}}>· Est. {h.year_established}</span>
            )}
          </div>
          </div>
        </div>
      </div>

      {/* ── STATS BAR ── */}
      {hasStats && (
        <div style={{background:"#fff",borderBottom:"1px solid #f1f5f9",
          boxShadow:"0 2px 12px rgba(18,59,74,.06)"}}>
          <div style={{maxWidth:"1100px",margin:"0 auto",
            display:"flex",flexWrap:"wrap",divideX:"1px solid #f1f5f9"}}>
            {/* Aug 2026 (admin-reported bug: "one 00 is present, check
                it and remove it") — `h.bed_count && <StatBox .../>` is
                a classic React footgun: when bed_count is the NUMBER 0
                (a hospital where beds/ICU beds were never actually
                recorded, stored as 0 rather than left null), `0 && X`
                evaluates to the number 0 — and unlike false/null/
                undefined, React renders a bare 0 as literal text on the
                page. Two such zero stats sitting side-by-side (bed_count
                and icu_beds both unset-as-0) is exactly how a stray
                "00" ends up on screen. Fixed by checking `!= null`
                (true for 0, false for null/undefined) and rendering
                null instead of falling through to `&&`. */}
            {/* Aug 2026 (admin-reported bug: "one 00 is present, check
                it and remove it") — `h.bed_count && <StatBox .../>` is
                a classic React footgun: when bed_count is the NUMBER 0
                (a hospital where beds/ICU beds were never actually
                recorded, stored as 0 rather than left null), `0 && X`
                evaluates to the number 0 — and unlike false/null/
                undefined, React renders a bare 0 as literal text on the
                page. Two such zero stats sitting side-by-side (bed_count
                and icu_beds both unset-as-0) is exactly how a stray
                "00" ends up on screen. A stat that's genuinely 0/unset
                isn't meaningful to show at all (same as the admin's
                actual complaint — they want it gone, not showing a
                clean "0"), so this uses a ternary with an explicit null
                fallback instead of `&&`, which can never leak a bare
                falsy value into the page no matter what val is. */}
            {h.bed_count     ? <StatBox val={h.bed_count}     label="Total Beds"/> : null}
            {h.icu_beds      ? <StatBox val={h.icu_beds}      label="ICU Beds" color="#dc2626"/> : null}
            {h.doctors_count ? <StatBox val={h.doctors_count} label="Doctors"  color="var(--wc-green)"/> : null}
            {h.nurses_count  ? <StatBox val={h.nurses_count}  label="Nurses"   color="var(--wc-teal)"/> : null}
            {specs.length > 0 ? <StatBox val={specs.length}   label="Specialties" color="#7c3aed"/> : null}
          </div>
        </div>
      )}

      {/* ── MAIN CONTENT ── */}
      <div style={{maxWidth:"1100px",margin:"0 auto",padding:"0 20px 60px"}}>

        {/* Quick action bar */}
        <div style={{display:"flex",gap:"12px",flexWrap:"wrap",
          padding:"20px 0",borderBottom:"1px solid #f1f5f9",marginBottom:"4px"}}>
          {safeHttpUrl(h.website) && (
            <a href={safeHttpUrl(h.website)} target="_blank" rel="noopener noreferrer"
              style={{display:"inline-flex",alignItems:"center",gap:"7px",
                background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",color:"#fff",
                padding:"10px 22px",borderRadius:"9px",fontFamily:"'Inter',sans-serif",
                fontWeight:"700",fontSize:"13.5px",textDecoration:"none",
                boxShadow:"0 4px 14px rgba(91,158,50,.25)"}}>
              🌐 Visit Website
            </a>
          )}
          {h.treats_international && (
            <span style={{display:"inline-flex",alignItems:"center",gap:"7px",
              background:"#eff6ff",border:"1.5px solid #bfdbfe",color:"#1d4ed8",
              padding:"10px 18px",borderRadius:"9px",fontFamily:"'Inter',sans-serif",
              fontWeight:"700",fontSize:"13px"}}>
              🌍 International Patients Welcome
            </span>
          )}
          {h.ins_status && h.ins_status !== "none" && (
            <span style={{display:"inline-flex",alignItems:"center",gap:"7px",
              background:"var(--wc-sage)",border:"1.5px solid #86efac",color:"var(--wc-green)",
              padding:"10px 18px",borderRadius:"9px",fontFamily:"'Inter',sans-serif",
              fontWeight:"700",fontSize:"13px"}}>
              🏥 Insurance Accepted
            </span>
          )}
        </div>

        {/* ── TABS ── */}
        <div style={{borderBottom:"1px solid #e8f0fb",marginBottom:"28px",
          display:"flex",overflowX:"auto",gap:"4px"}}>
          {tabs.map(t=>(
            <button key={t.id} className={`hp-tab${tab===t.id?" on":""}`}
              onClick={()=>setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </div>

        {/* ── ABOUT ── */}
        {tab==="about" && (
          <div className="hp-card">
            {(h.about_hospital || h.notes) && (
              <div className="hp-section">
                <h2 style={{fontFamily:"'Manrope',sans-serif",fontSize:"24px",
                  fontWeight:"700",color:"var(--wc-navy)",margin:"0 0 14px"}}>About</h2>
                <p style={{fontFamily:"'Inter',sans-serif",fontSize:"15px",color:"#475569",
                  lineHeight:"1.8",fontWeight:"300",margin:0}}>
                  {h.about_hospital || h.notes}
                </p>
              </div>
            )}

            {/* Key info grid */}
            <div className="hp-section">
              <h2 style={{fontFamily:"'Manrope',sans-serif",fontSize:"24px",
                fontWeight:"700",color:"var(--wc-navy)",margin:"0 0 16px"}}>Hospital Details</h2>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(min(220px,100%),1fr))",gap:"12px"}}>
                {[
                  h.hospital_type      && ["🏥","Type",            h.hospital_type],
                  h.ownership          && ["🏛️","Ownership",       h.ownership],
                  h.year_established   && ["📅","Established",      h.year_established],
                  h.bed_count          && ["🛏️","Total Beds",       h.bed_count],
                  h.icu_beds           && ["🚨","ICU Beds",         h.icu_beds],
                  h.doctors_count      && ["👨‍⚕️","Doctors",        h.doctors_count],
                  h.nurses_count       && ["👩‍⚕️","Nurses",         h.nurses_count],
                  h.city               && ["📍","Location",          `${h.city}, ${h.state}`],
                ].filter(Boolean).map(([ic,label,val])=>(
                  <div key={label} style={{background:"#f8faff",border:"1px solid #e8f0fb",
                    borderRadius:"10px",padding:"14px 16px",display:"flex",
                    alignItems:"center",gap:"12px"}}>
                    <span style={{fontSize:"20px",flexShrink:0}}>{ic}</span>
                    <div>
                      <p style={{fontFamily:"'Inter',sans-serif",fontSize:"10.5px",
                        fontWeight:"700",color:"#6b7688",textTransform:"uppercase",
                        letterSpacing:"0.8px",margin:0}}>{label}</p>
                      <p style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",
                        fontWeight:"700",color:"var(--wc-navy)",margin:"2px 0 0"}}>{val}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Accreditations */}
            {accrs.length > 0 && (
              <div className="hp-section">
                <h2 style={{fontFamily:"'Manrope',sans-serif",fontSize:"22px",
                  fontWeight:"700",color:"var(--wc-navy)",margin:"0 0 14px"}}>Accreditations</h2>
                <div style={{display:"flex",flexWrap:"wrap",gap:"8px"}}>
                  {accrs.map((a,i)=>(
                    <span key={i} className="hp-chip"
                      style={{background:"#eff6ff",border:"1.5px solid #bfdbfe",color:"#1d4ed8"}}>
                      ✓ {a}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Insurance */}
            {h.ins_list && (
              <div className="hp-section">
                <h2 style={{fontFamily:"'Manrope',sans-serif",fontSize:"22px",
                  fontWeight:"700",color:"var(--wc-navy)",margin:"0 0 10px"}}>Insurance Accepted</h2>
                <p style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",
                  color:"#475569",lineHeight:"1.7",margin:0}}>{h.ins_list}</p>
              </div>
            )}

            {/* International */}
            {(h.treats_international || h.interpreter_languages) && (
              <div className="hp-section">
                <h2 style={{fontFamily:"'Manrope',sans-serif",fontSize:"22px",
                  fontWeight:"700",color:"var(--wc-navy)",margin:"0 0 12px"}}>International Patients</h2>
                <div style={{display:"flex",flexWrap:"wrap",gap:"10px"}}>
                  {h.treats_international && (
                    <span className="hp-chip"
                      style={{background:"var(--wc-sage)",border:"1px solid #86efac",color:"var(--wc-green)"}}>
                      🌍 International patients welcome
                    </span>
                  )}
                  {h.interpreter_languages && (
                    <span className="hp-chip"
                      style={{background:"#faf5ff",border:"1px solid #ddd6fe",color:"#7c3aed"}}>
                      🗣️ Interpreter: {h.interpreter_languages}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── DOCTORS ── */}
        {tab==="doctors" && (
          <div className="hp-card">
            <h2 style={{fontFamily:"'Manrope',sans-serif",fontSize:"24px",
              fontWeight:"700",color:"var(--wc-navy)",margin:"0 0 20px"}}>Doctors</h2>
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(min(240px,100%),1fr))",gap:"12px"}}>
              {doctors.map((s,i)=>(
                <div key={i} style={{background:"#f8faff",border:"1px solid #e8f0fb",
                  borderRadius:"10px",padding:"14px 16px"}}>
                  <p style={{fontFamily:"'Inter',sans-serif",fontSize:"15px",
                    fontWeight:"700",color:"var(--wc-navy)",margin:"0 0 6px"}}>
                    {s.name || "Doctor"}
                  </p>
                  {s.qualification && <p style={{margin:"0 0 4px",fontSize:"13px",color:"#334155"}}>{s.qualification}</p>}
                  {s.specialization && <p style={{margin:"0 0 4px",fontSize:"13px",color:"var(--wc-green)",fontWeight:600}}>{s.specialization}</p>}
                  {s.registration_number && <p style={{margin:"0 0 4px",fontSize:"12.5px",color:"var(--wc-muted)"}}>Reg. No: {s.registration_number}</p>}
                  {s.years_of_experience !== "" && s.years_of_experience != null && (
                    <p style={{margin:"0 0 4px",fontSize:"12.5px",color:"var(--wc-muted)"}}>{s.years_of_experience} yrs experience</p>
                  )}
                  {s.opd_timings && <p style={{margin:0,fontSize:"12.5px",color:"var(--wc-muted)"}}>OPD: {s.opd_timings}</p>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── SPECIALTIES ── */}
        {tab==="specialties" && (
          <div className="hp-card">
            <h2 style={{fontFamily:"'Manrope',sans-serif",fontSize:"24px",
              fontWeight:"700",color:"var(--wc-navy)",margin:"0 0 20px"}}>Medical Specialties</h2>

            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",fontWeight:"700",
              color:"var(--wc-muted)",textTransform:"uppercase",letterSpacing:"1.2px",marginBottom:"12px"}}>
              All Specialties
            </p>
            <div style={{display:"flex",flexWrap:"wrap",gap:"8px"}}>
              {specs.map((s,i)=>{
                // Hospital "specialties" are admin free-text (not
                // guaranteed to exactly match the platform's specialty
                // list), so only add the illustrated icon when the name
                // resolves to one of the 25 bundled SVGs — otherwise
                // keep the plain text chip exactly as it was before.
                const iconVal = resolveSpecialtyIcon(s, null);
                const isIllustration = /^(https?:\/\/|\/)/.test(iconVal || "");
                return (
                  <span key={i} className="hp-chip"
                    style={{background:"var(--wc-sage)",border:"1.5px solid #bbf7d0",color:"var(--wc-green)",
                      fontSize:"13px",padding:"7px 16px",display:"inline-flex",alignItems:"center",gap:"7px"}}>
                    {isIllustration && <img loading="lazy" src={iconVal} alt="" width={16} height={16} style={{borderRadius:"50%"}} />}
                    {s}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {/* ── INFRASTRUCTURE ── */}
        {tab==="infra" && (
          <div className="hp-card">
            <h2 style={{fontFamily:"'Manrope',sans-serif",fontSize:"24px",
              fontWeight:"700",color:"var(--wc-navy)",margin:"0 0 20px"}}>Infrastructure & Facilities</h2>
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(min(180px,100%),1fr))",gap:"12px"}}>
              {infra.map((item,i)=>(
                <div key={i} style={{background:"#fff",border:"1px solid #e8f0fb",
                  borderRadius:"10px",padding:"14px 16px",display:"flex",
                  alignItems:"center",gap:"10px",
                  boxShadow:"0 2px 8px rgba(18,59,74,.05)"}}>
                  <span style={{fontSize:"20px"}}>✅</span>
                  <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",
                    fontWeight:"600",color:"var(--wc-navy)",margin:0}}>{item}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── BANNERS ── */}
        {tab==="banners" && (
          <div className="hp-card">
            <h2 style={{fontFamily:"'Manrope',sans-serif",fontSize:"24px",
              fontWeight:"700",color:"var(--wc-navy)",margin:"0 0 20px"}}>Promotions & Campaigns</h2>
            <BannerSlider banners={banners}/>
          </div>
        )}

        {/* ── GALLERY ── */}
        {tab==="gallery" && (
          <div className="hp-card">
            <h2 style={{fontFamily:"'Manrope',sans-serif",fontSize:"24px",
              fontWeight:"700",color:"var(--wc-navy)",margin:"0 0 20px"}}>Photo Gallery</h2>
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(min(260px,100%),1fr))",gap:"14px"}}>
              {(h.photos||[]).map((p,i)=>(
                <img loading="lazy" key={i} src={p} alt={`Photo ${i+1}`}
                  style={{width:"100%",height:"200px",objectFit:"contain",background:"#f1f5f9",
                    borderRadius:"12px",border:"1px solid var(--wc-border)"}}/>
              ))}
            </div>
          </div>
        )}

        {/* ── VIDEOS ── */}
        {tab==="videos" && (
          <div className="hp-card">
            {videos.length > 0 && (
              <div style={{marginBottom:"32px"}}>
                <h2 style={{fontFamily:"'Manrope',sans-serif",fontSize:"24px",
                  fontWeight:"700",color:"var(--wc-navy)",margin:"0 0 16px"}}>🎬 Promotional Videos</h2>
                <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(min(280px,100%),1fr))",gap:"14px"}}>
                  {videos.map((v,i)=><VideoCard key={i} item={v}/>)}
                </div>
              </div>
            )}
            {interviews.length > 0 && (
              <div>
                <h2 style={{fontFamily:"'Manrope',sans-serif",fontSize:"24px",
                  fontWeight:"700",color:"var(--wc-navy)",margin:"0 0 16px"}}>🩺 Doctor Interviews</h2>
                <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(min(280px,100%),1fr))",gap:"14px"}}>
                  {interviews.map((v,i)=><VideoCard key={i} item={v} label="Doctor Interview"/>)}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
