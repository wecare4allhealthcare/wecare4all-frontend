import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import SEO, { breadcrumbJsonLd } from "../../components/SEO";
import { BookingModal } from "./Doctors";

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

export default function DoctorPublicProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [doc, setDoc] = useState(null);
  const [book, setBook] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API}/doctors/${id}`);
        if (!res.ok) { setDoc(false); return; }
        setDoc(await res.json());
      } catch { setDoc(false); }
    })();
  }, [id]);

  const jsonLd = useMemo(() => {
    if (!doc) return breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Find a Doctor", path: "/doctors" }]);
    return [
      breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Find a Doctor", path: "/doctors" },
        { name: doc.full_name, path: `/doctors/${doc.id}` },
      ]),
      {
        "@type": "Physician",
        name: doc.full_name,
        medicalSpecialty: (doc.specializations && doc.specializations.length ? doc.specializations : [doc.specialization]).filter(Boolean),
        image: doc.photo_url || undefined,
        description: doc.details || doc.qualification,
      },
    ];
  }, [doc]);

  if (doc === null) {
    return <div style={{ padding: 80, textAlign: "center", fontFamily: "'Inter',sans-serif" }}>Loading profile…</div>;
  }
  if (doc === false) {
    return (
      <div style={{ padding: 80, textAlign: "center" }}>
        <SEO title="Profile not found" path={`/doctors/${id}`} noindex />
        <p>This profile is not available.</p>
        <Link to="/doctors">Back to doctors</Link>
      </div>
    );
  }

  const isPhysio = doc.provider_type === "physiotherapist";
  const specs = (doc.specializations && doc.specializations.length ? doc.specializations : [doc.specialization]).filter(Boolean).join(" · ");

  return (
    <div style={{ background: "#f0f6fc", minHeight: "70vh" }}>
      <SEO title={`${doc.full_name} — ${specs || (isPhysio ? "Physiotherapist" : "Specialist")}`}
        description={`${doc.full_name}, ${doc.qualification || ""} ${specs}. Book a consultation or request a second opinion with We Care 4 'all'.`}
        path={`/doctors/${doc.id}`} image={doc.photo_url} jsonLd={jsonLd} />

      <section style={{ background: "linear-gradient(135deg,var(--wc-navy-deepest),var(--wc-navy))", padding: "36px 20px 48px" }}>
        <div style={{ maxWidth: 980, margin: "0 auto", display: "grid", gridTemplateColumns: "160px 1fr", gap: 24, alignItems: "center" }}>
          <div style={{ width: 160, height: 160, borderRadius: 16, overflow: "hidden", background: "#123", border: "3px solid rgba(255,255,255,.2)" }}>
            {doc.photo_url
              ? <img src={doc.photo_url} alt={doc.full_name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              : <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 48 }}>{doc.full_name?.[0]}</div>}
          </div>
          <div>
            <p style={{ color: "var(--wc-green-pale)", fontFamily: "'Inter',sans-serif", fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase", margin: "0 0 8px" }}>
              {isPhysio ? "Verified Physiotherapist" : "Verified Specialist"}
            </p>
            <h1 style={{ fontFamily: "'Manrope',sans-serif", color: "#fff", fontSize: "clamp(26px,4vw,40px)", margin: "0 0 8px" }}>{doc.full_name}</h1>
            <p style={{ color: "rgba(255,255,255,.75)", fontFamily: "'Inter',sans-serif", margin: "0 0 8px" }}>{specs}</p>
            <p style={{ color: "rgba(255,255,255,.6)", fontFamily: "'Inter',sans-serif", margin: 0 }}>
              {[doc.qualification, doc.experience_yrs && `${doc.experience_yrs}+ years`, doc.location].filter(Boolean).join(" · ")}
            </p>
            {doc.registration_number && (
              <p style={{ display: "inline-block", marginTop: 12, background: "rgba(16,185,129,.18)", color: "#bbf7d0",
                border: "1px solid rgba(16,185,129,.35)", borderRadius: 50, padding: "4px 12px",
                fontFamily: "'Inter',sans-serif", fontSize: 12, fontWeight: 700 }}>
                ✓ Registered · {doc.registration_number}
              </p>
            )}
          </div>
        </div>
      </section>

      <section style={{ maxWidth: 980, margin: "0 auto", padding: "28px 20px 60px", display: "grid", gridTemplateColumns: "1.4fr .8fr", gap: 20 }}>
        <div style={{ background: "#fff", border: "1px solid var(--wc-border)", borderRadius: 16, padding: 24 }}>
          <h2 style={{ fontFamily: "'Manrope',sans-serif", color: "var(--wc-navy)", marginTop: 0 }}>About</h2>
          <p style={{ fontFamily: "'Inter',sans-serif", lineHeight: 1.8, color: "#334155" }}>
            {doc.details || `${doc.full_name} consults with patients through We Care 4 'all' for ${specs || "specialist care"}.`}
          </p>
          {doc.certifications && <p style={{ fontFamily: "'Inter',sans-serif", color: "var(--wc-muted)" }}><strong>Certifications:</strong> {doc.certifications}</p>}
        </div>
        <aside style={{ background: "#fff", border: "1px solid var(--wc-border)", borderRadius: 16, padding: 22, height: "fit-content" }}>
          {doc.consultation_fee > 0 && (
            <p style={{ fontFamily: "'Manrope',sans-serif", fontSize: 28, fontWeight: 700, color: "var(--wc-green)", margin: "0 0 12px" }}>₹{doc.consultation_fee}</p>
          )}
          <button onClick={() => setBook(true)}
            style={{ width: "100%", padding: 13, border: "none", borderRadius: 9, cursor: "pointer",
              background: "linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))", color: "#fff",
              fontFamily: "'Inter',sans-serif", fontWeight: 700, marginBottom: 10 }}>
            Consult / Book appointment
          </button>
          <Link to="/second-opinion" style={{ display: "block", textAlign: "center", padding: 12, borderRadius: 9,
            border: "1.5px solid var(--wc-navy)", color: "var(--wc-navy)", fontFamily: "'Inter',sans-serif", fontWeight: 700 }}>
            Request Second Opinion
          </Link>
        </aside>
      </section>

      {book && (
        <BookingModal
          doc={doc}
          onClose={() => setBook(false)}
          onSuccess={(appointmentId, isSponsored) => {
            setBook(false);
            if (appointmentId && doc.consultation_fee > 0 && !isSponsored) navigate(`/patient/payment/${appointmentId}`);
          }}
        />
      )}
      <style>{`@media(max-width:760px){section div[style*="grid-template-columns: 160px"], section[style*="grid-template-columns: 1.4fr"]{grid-template-columns:1fr !important;}}`}</style>
    </div>
  );
}
