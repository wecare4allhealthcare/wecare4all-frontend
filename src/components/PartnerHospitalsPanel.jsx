/**
 * PartnerHospitalsPanel.jsx — floating "Partner Hospitals" card, fixed
 * bottom-right, positioned above the FloatingFAQ chat button.
 *
 * Nov 2026 (admin request):
 *  - It no longer opens by itself. It used to auto-open on desktop and sat
 *    on top of the hero "Patient looking for / Hospital looking for"
 *    dropdowns, and visitors could not be expected to know they had to close
 *    it. It now starts as a slim pill that cycles through the partner names
 *    (so the partners stay visible), and only opens when the visitor taps it.
 *  - When opened it closes again on an outside click or Esc, so it can never
 *    sit over whatever the visitor taps next.
 *  - No partnership tier (Strategic / Growth / Basic) is shown to visitors.
 *    Strategic partners are simply listed first, then Growth. Tiers are only
 *    visible in the admin dashboard.
 */
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import HospitalLogo from "./HospitalLogo";

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

const CSS = `
.php-wrap{ animation: phpIn .35s ease both; }
@keyframes phpIn{ from{opacity:0; transform:translateY(8px)} to{opacity:1; transform:translateY(0)} }
.php-item{ display:flex; gap:10px; align-items:center; padding:10px 12px;
  border-bottom:1px solid #f1f5f9; text-decoration:none; }
.php-item:last-child{ border-bottom:none; }
.php-item:hover{ background:var(--wc-warm-white); }
.php-list::-webkit-scrollbar{ width:5px; }
.php-list::-webkit-scrollbar-thumb{ background:#cbd5e1; border-radius:3px; }
.php-name{ animation: phpName .45s ease both; }
@keyframes phpName{ from{opacity:0; transform:translateY(4px)} to{opacity:1; transform:translateY(0)} }
@media(max-width:560px){
  .php-panel{ width:250px!important; }
}
@media(prefers-reduced-motion:reduce){ .php-name,.php-wrap{ animation:none; } }
`;

// Strategic first, then Growth. (Order only; the tier itself is never displayed.)
const RANK = { strategic: 0, growth: 1 };

export default function PartnerHospitalsPanel() {
  const [hospitals, setHospitals] = useState(null);
  const [open, setOpen] = useState(false);   // always starts collapsed
  const [idx, setIdx] = useState(0);         // which name the pill is showing
  const wrapRef = useRef(null);

  useEffect(() => {
    (async () => {
      try {
        const res  = await fetch(`${API}/empanelment/partner-hospitals`);
        const json = await res.json();
        setHospitals((json.hospitals || [])
          .filter(h => h.tier in RANK)
          .sort((a, b) => RANK[a.tier] - RANK[b.tier]));
      } catch { setHospitals([]); }
    })();
  }, []);

  // Pill teaser: rotate through partner names while collapsed.
  const count = hospitals ? hospitals.length : 0;
  useEffect(() => {
    if (open || count < 2) return undefined;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const id = setInterval(() => setIdx(i => (i + 1) % count), 3500);
    return () => clearInterval(id);
  }, [open, count]);

  // Close on outside click / Esc so the open card never lingers over the page.
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    const onKey  = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown, { passive: true });
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!hospitals || hospitals.length === 0) return null;
  const current = hospitals[idx % hospitals.length];

  return (
    <div ref={wrapRef} className="php-wrap" style={{
      position:"fixed", bottom:"100px", right:"20px", zIndex:950,
      fontFamily:"'Inter',sans-serif",
    }}>
      <style>{CSS}</style>

      {open ? (
        <div className="php-panel" style={{
          width:"280px", background:"#fff", borderRadius:"14px", overflow:"hidden",
          boxShadow:"0 16px 40px rgba(18,59,74,.24)", border:"1px solid var(--wc-border)",
        }}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between",
            padding:"12px 14px", background:"linear-gradient(135deg,var(--wc-navy),var(--wc-navy-mid))" }}>
            <p style={{ fontSize:"13px", fontWeight:"700", color:"#fff", margin:0 }}>Partner Hospitals</p>
            <button onClick={() => setOpen(false)} aria-label="Close partner hospitals"
              style={{ width:"28px", height:"28px", borderRadius:"8px", border:"none",
                background:"rgba(255,255,255,.12)", cursor:"pointer",
                display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9"/>
              </svg>
            </button>
          </div>

          <div className="php-list" style={{ maxHeight:"320px", overflowY:"auto" }}>
            {hospitals.map(h => {
              const photo    = h.photos?.[0] || null;
              const banner   = h.banners?.[0]?.url || h.banners?.[0] || null;
              const heroImg  = banner || photo;
              const hasVideo = (h.videos?.length || 0) > 0 || (h.doctor_interviews?.length || 0) > 0;
              const place    = [h.city, h.state].filter(Boolean).join(", ");
              const play = (
                <div style={{ position:"absolute", inset:0, borderRadius:"9px", background:"rgba(18,59,74,.32)",
                  display:"flex", alignItems:"center", justifyContent:"center" }}>
                  <div style={{ width:"20px", height:"20px", borderRadius:"50%", background:"rgba(255,255,255,.92)",
                    display:"flex", alignItems:"center", justifyContent:"center" }}>
                    <span style={{ fontSize:"9px", marginLeft:"1px" }}>▶</span>
                  </div>
                </div>
              );
              return (
                <Link key={h.id} to={`/our-hospitals/${h.id}`} className="php-item" onClick={() => setOpen(false)}>
                  {h.logo_url ? (
                    <div style={{ position:"relative", flexShrink:0 }}>
                      <HospitalLogo logoUrl={h.logo_url} name={h.hospital_name} size={48} rounded={9} />
                      {hasVideo && play}
                    </div>
                  ) : (
                    <div style={{ width:"48px", height:"48px", borderRadius:"9px", flexShrink:0, position:"relative",
                      overflow:"hidden", display:"flex", alignItems:"center", justifyContent:"center",
                      background: heroImg ? `url(${heroImg}) center/cover no-repeat`
                        : "linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))" }}>
                      {!heroImg && <span style={{ fontSize:"20px" }}>🏥</span>}
                      {hasVideo && play}
                    </div>
                  )}
                  <div style={{ flex:1, minWidth:0 }}>
                    <p style={{ fontSize:"12.5px", fontWeight:"700", color:"var(--wc-navy)", margin:0,
                      whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
                      {h.hospital_name}
                    </p>
                    {place && (
                      <p style={{ fontSize:"10.5px", color:"#6b7688", margin:"2px 0 0",
                        whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>📍 {place}</p>
                    )}
                  </div>
                  {hasVideo ? (
                    <span style={{ fontSize:"9.5px", fontWeight:"700", color:"#1d4ed8", flexShrink:0, whiteSpace:"nowrap" }}>▶ Watch</span>
                  ) : (
                    <span style={{ fontSize:"11px", color:"#6b7688", flexShrink:0 }}>→</span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      ) : (
        <button onClick={() => setOpen(true)} aria-label="Show partner hospitals" style={{
          display:"flex", alignItems:"center", gap:"8px", padding:"9px 14px", maxWidth:"250px",
          borderRadius:"50px", border:"1px solid var(--wc-border)", background:"#fff",
          boxShadow:"0 8px 24px rgba(18,59,74,.18)", cursor:"pointer",
        }}>
          <span style={{ fontSize:"15px", flexShrink:0 }}>🏥</span>
          <span style={{ minWidth:0, textAlign:"left" }}>
            <span style={{ display:"block", fontSize:"9.5px", fontWeight:"700", color:"#6b7688", letterSpacing:".6px", textTransform:"uppercase" }}>Partner Hospitals</span>
            <span key={current.id} className="php-name" style={{ display:"block", fontSize:"12px", fontWeight:"700", color:"var(--wc-navy)",
              whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis", maxWidth:"150px" }}>
              {current.hospital_name}
            </span>
          </span>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#6b7688" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink:0 }}>
            <polyline points="18 15 12 9 6 15"/>
          </svg>
        </button>
      )}
    </div>
  );
}
