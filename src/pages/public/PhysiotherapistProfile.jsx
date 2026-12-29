import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import SEO, { breadcrumbJsonLd } from "../../components/SEO";
import PhysioBadge from "../../components/PhysioBadge";
import PhysiotherapyBookingModal from "../../components/PhysiotherapyBookingModal";
import { availableSessions, parseTherapyAreas, physioRequest, rupees, sessionFee } from "../../utils/physiotherapy";

export default function PhysiotherapistProfile() {
  const { id } = useParams();
  const [physio, setPhysio] = useState(null);
  const [booking, setBooking] = useState(false);

  useEffect(() => {
    let stale = false;
    setPhysio(null);
    physioRequest(`/${id}`)
      .then((json) => { if (!stale) setPhysio(json); })
      .catch(() => { if (!stale) setPhysio(false); });
    return () => { stale = true; };
  }, [id]);

  const jsonLd = useMemo(() => {
    const crumbs = [{ name: "Home", path: "/" }, { name: "Physiotherapy & Rehabilitation", path: "/physiotherapists" }];
    if (!physio) return breadcrumbJsonLd(crumbs);
    return [
      breadcrumbJsonLd([...crumbs, { name: physio.full_name, path: `/physiotherapists/${physio.id}` }]),
      { "@type": "Person", name: physio.full_name, jobTitle: "Physiotherapist",
        image: physio.profile_image || undefined, description: physio.bio || physio.qualification },
    ];
  }, [physio]);

  if (physio === null) return <div style={{ padding: 80, textAlign: "center", fontFamily: "'Inter',sans-serif" }}>Loading profile…</div>;
  if (physio === false) {
    return (
      <div style={{ padding: 80, textAlign: "center", fontFamily: "'Inter',sans-serif" }}>
        <SEO title="Profile not found" path={`/physiotherapists/${id}`} noindex />
        <p>This physiotherapist profile is not available.</p>
        <Link to="/physiotherapists">Back to Physiotherapy &amp; Rehabilitation</Link>
      </div>
    );
  }

  const place = [physio.area, physio.city].filter(Boolean).join(", ");
  return (
    <div style={{ background: "#f0f6fc", minHeight: "70vh", fontFamily: "'Inter',sans-serif" }}>
      <SEO title={`${physio.full_name} — Certified Physiotherapist`} path={`/physiotherapists/${physio.id}`}
        image={physio.profile_image} jsonLd={jsonLd}
        description={`${physio.full_name}, certified physiotherapist${physio.specialization ? ` in ${physio.specialization}` : ""}. Book a physiotherapy session with We Care 4 'all'.`} />
      <section style={{ background: "linear-gradient(135deg,var(--wc-navy-deepest),var(--wc-navy))", padding: "40px 20px" }}>
        <div style={{ maxWidth: 980, margin: "0 auto", display: "flex", flexWrap: "wrap", gap: 24, alignItems: "center" }}>
          <div style={{ width: 150, height: 150, borderRadius: 16, overflow: "hidden", background: "var(--wc-teal)", flexShrink: 0 }}>
            {physio.profile_image
              ? <img src={physio.profile_image} alt={physio.full_name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              : <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 48 }}>{physio.full_name?.[0]}</div>}
          </div>
          <div style={{ flex: "1 1 260px" }}>
            <h1 style={{ fontFamily: "'Manrope',sans-serif", color: "#fff", fontSize: "clamp(26px,4vw,40px)", margin: "0 0 10px" }}>{physio.full_name}</h1>
            <PhysioBadge qualification={physio.qualification} onDark />
            {parseTherapyAreas(physio.therapy_areas || physio.specialization).length > 0 && (
              <p style={{ color: "rgba(255,255,255,.8)", margin: "10px 0 6px" }}>
                {parseTherapyAreas(physio.therapy_areas || physio.specialization).join(" · ")}
              </p>
            )}
            <p style={{ color: "rgba(255,255,255,.65)", margin: 0, fontSize: 14 }}>
              {[physio.experience_years > 0 && `${physio.experience_years}+ years`, place].filter(Boolean).join(" · ")}
            </p>
            {physio.registration_number && (
              <p style={{ color: "#bbf7d0", fontSize: 12, fontWeight: 700, margin: "10px 0 0" }}>✓ Registration · {physio.registration_number}</p>
            )}
          </div>
        </div>
      </section>
      <section style={{ maxWidth: 1020, margin: "0 auto", padding: "28px 20px 60px", display: "flex", flexWrap: "wrap", gap: 20, alignItems: "flex-start" }}>
        <div style={{ flex: "2 1 320px", background: "#fff", border: "1px solid var(--wc-border)", borderRadius: 16, padding: 24 }}>
          <h2 style={{ fontFamily: "'Manrope',sans-serif", color: "var(--wc-navy)", marginTop: 0 }}>About</h2>
          <p style={{ lineHeight: 1.8, color: "#334155", whiteSpace: "pre-line" }}>
            {physio.bio || `${physio.full_name} provides physiotherapy and rehabilitation sessions through We Care 4 'all'.`}
          </p>
        </div>
        <aside style={{ flex: "1 1 260px", background: "#fff", border: "1px solid var(--wc-border)", borderRadius: 16, padding: 22 }}>
          {availableSessions(physio).map((s) => (
            <div key={s.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 14, marginBottom: 10, color: "var(--wc-navy)" }}>
              <span>{s.icon} {s.label}</span><strong>{rupees(sessionFee(physio, s.id))}</strong>
            </div>
          ))}
          <button onClick={() => setBooking(true)} style={{ width: "100%", marginTop: 8, padding: 13, border: "none", borderRadius: 9, cursor: "pointer",
            background: "linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))", color: "#fff", fontFamily: "inherit", fontWeight: 700 }}>
            Book a Visit
          </button>
          <Link to="/physiotherapists" style={{ display: "block", textAlign: "center", marginTop: 12, fontSize: 13, fontWeight: 700, color: "var(--wc-teal)" }}>
            Browse physiotherapists
          </Link>
        </aside>
      </section>
      {booking && <PhysiotherapyBookingModal physio={physio} onClose={() => setBooking(false)} />}
    </div>
  );
}
