import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import SEO, { breadcrumbJsonLd } from "../../components/SEO";
import { PAGE_KEYWORDS } from "../../constants/seoKeywords";
import PhysioBadge from "../../components/PhysioBadge";
import PhysiotherapyBookingModal from "../../components/PhysiotherapyBookingModal";
import { availableSessions, parseTherapyAreas, PHYSIO_CATEGORIES, PHYSIO_FILTER_OPTIONS, physioRequest, PUBLIC_SESSION_TYPES, sessionFeeLabel } from "../../utils/physiotherapy";

const EMPTY_FILTERS = { category: "", mode: "", specialization: "", city: "", search: "" };

const CSS = `
.ptl{font-family:'Inter',sans-serif;background:#f0f6fc;min-height:80vh;}
.ptl *{box-sizing:border-box;}
.ptl-wrap{max-width:1200px;margin:0 auto;padding:0 16px;}
.ptl-grid{display:grid;grid-template-columns:1fr;gap:18px;}
@media(min-width:640px){.ptl-grid{grid-template-columns:repeat(2,1fr);}}
@media(min-width:1000px){.ptl-grid{grid-template-columns:repeat(3,1fr);}}
.ptl-card{background:#fff;border:1px solid var(--wc-border);border-radius:16px;overflow:hidden;display:flex;flex-direction:column;}
.ptl-chip{padding:7px 14px;border-radius:50px;border:1.5px solid var(--wc-border);background:#fff;font-family:inherit;font-size:12.5px;font-weight:600;color:#374151;cursor:pointer;white-space:nowrap;}
.ptl-chip.on{background:var(--wc-sage);border-color:var(--wc-green);color:var(--wc-green);}
.ptl-sel{padding:8px 12px;border-radius:50px;border:1.5px solid var(--wc-border);background:#fff;font-family:inherit;font-size:13px;font-weight:600;color:#374151;max-width:100%;}
.ptl-cats{display:flex;gap:10px;overflow-x:auto;padding:2px 2px 10px;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;}
.ptl-cat{display:flex;flex-direction:column;align-items:flex-start;text-align:left;flex:0 0 min(220px,78vw);scroll-snap-align:start;background:#fff;border:1.5px solid var(--wc-border);border-radius:14px;padding:14px;box-shadow:0 2px 10px rgba(18,59,74,.05);font-family:inherit;cursor:pointer;transition:border-color .15s,box-shadow .15s,background .15s;}
.ptl-cat:hover{border-color:var(--wc-green);box-shadow:0 4px 14px rgba(18,59,74,.1);}
.ptl-cat:focus-visible{outline:2px solid var(--wc-green);outline-offset:2px;}
.ptl-cat.on{background:var(--wc-sage);border-color:var(--wc-green);}
.ptl-cat.featured{border-color:var(--wc-green);box-shadow:0 4px 16px rgba(91,158,50,.16);}
.ptl-cat-ic{font-size:22px;margin-bottom:6px;}
.ptl-cat-t{font-size:13.5px;font-weight:700;color:var(--wc-navy);margin-bottom:4px;line-height:1.3;}
.ptl-cat.on .ptl-cat-t,.ptl-cat.featured .ptl-cat-t{color:var(--wc-green);}
.ptl-cat-d{font-size:11.5px;line-height:1.5;color:var(--wc-muted);}
@media(min-width:900px){.ptl-cats{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:14px;overflow:visible;padding-bottom:0;}.ptl-cat{flex:unset;padding:18px;}.ptl-cat-t{font-size:14px;}.ptl-cat-d{font-size:12px;line-height:1.55;}}
.ptl-btn{width:100%;padding:12px;border:none;border-radius:9px;background:linear-gradient(135deg,var(--wc-green),var(--wc-green-dark));color:#fff;font-family:inherit;font-weight:700;font-size:15px;cursor:pointer;box-shadow:0 4px 14px rgba(91,158,50,.28);}
.ptl-skel{height:360px;border-radius:16px;background:linear-gradient(90deg,#e6f1f8,#f8fbfe,#e6f1f8);background-size:200% 100%;animation:ptlShimmer 1.2s ease-in-out infinite;}
@keyframes ptlShimmer{0%{background-position:100% 0}100%{background-position:-100% 0}}
`;

const PHYSIO_DESCRIPTION = "Book physiotherapy at doorstep in Chennai: physio home service, sports therapist home visit, pain therapy, paediatric therapist, neuro therapist and rehab services.";

const PHYSIO_JSONLD = [
  breadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Physiotherapy & Rehabilitation", path: "/physiotherapists" },
  ]),
  {
    "@type": "Service",
    "serviceType": "Physiotherapy and Rehabilitation",
    "name": "Physiotherapy & Rehabilitation Sessions",
    "description": PHYSIO_DESCRIPTION,
    "url": "https://www.wecare4all.in/physiotherapists",
    "provider": { "@type": "MedicalBusiness", "name": "We Care 4 'all'", "url": "https://www.wecare4all.in/" },
    "areaServed": "Chennai, Tamil Nadu, India",
    "hasOfferCatalog": {
      "@type": "OfferCatalog",
      "name": "Physiotherapy Session Types",
      "itemListElement": ["Physiotherapy Home Visit", "Clinic Physiotherapy", "Sports Therapy"]
        .map((name) => ({ "@type": "Offer", "itemOffered": { "@type": "Service", "name": name } })),
    },
  },
];

const CROSS_SERVICES = [
  {
    title: "Nursing Care & Attendant Care",
    text: "Home nursing and attendant support when recovery needs more than a physiotherapy session.",
    to: "/home-healthcare#nursing-care",
    label: "See nursing and attendant care",
  },
  {
    title: "Home Diagnostics",
    text: "Book sample collection and diagnostic tests at home alongside your rehab plan.",
    to: "/home-healthcare#diagnostics",
    label: "See home diagnostics",
  },
  {
    title: "Care+ Family Plan",
    text: "Geriatric, palliative and family care support for longer recovery at home.",
    to: "/care-plus",
    label: "See Care+ Family Plan",
  },
];

function physioInitials(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "PT";
  return parts.slice(0, 2).map((p) => p[0].toUpperCase()).join("");
}

function PhysioCard({ physio, onBook }) {
  const { t } = useTranslation();
  const name = physio.full_name || "Physiotherapist";
  const photoAlt = `${name}, physiotherapist${physio.specialization ? ` (${physio.specialization})` : ""}`;
  const place = [physio.area, physio.city].filter(Boolean).join(", ");
  const sessions = availableSessions(physio);
  const showVisitFee = sessions.some((s) => s.id === "home_visit");
  const showClinicFee = sessions.some((s) => s.id === "clinic");
  return (
    <article className="ptl-card">
      <div style={{ height: 200, background: "#e6f1f8", position: "relative" }}>
        {physio.profile_image
          ? <img loading="lazy" src={physio.profile_image} alt={photoAlt} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          : <div style={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
              gap: 8, color: "#fff", background: "linear-gradient(135deg,var(--wc-navy),var(--wc-teal))", padding: 16, textAlign: "center" }}>
              <span style={{ width: 72, height: 72, borderRadius: "50%", background: "rgba(255,255,255,.16)", display: "flex",
                alignItems: "center", justifyContent: "center", fontSize: 26, fontWeight: 700 }}>{physioInitials(name)}</span>
              <span style={{ fontSize: 14, fontWeight: 700, lineHeight: 1.3 }}>{name}</span>
              <span style={{ fontSize: 12, opacity: 0.85 }}>{physio.specialization || "Certified Physiotherapist"}</span>
            </div>}
        <div style={{ position: "absolute", top: 8, right: 8, display: "flex", flexDirection: "column", gap: 4, alignItems: "flex-end" }}>
          {sessions.map((s) => (
            <span key={s.id} style={{ background: "var(--wc-navy)", color: "#fff", fontSize: 10, fontWeight: 700, padding: "2px 8px", borderRadius: 50 }}>
              {s.icon} {s.label}
            </span>
          ))}
        </div>
      </div>
      <div style={{ padding: 16, display: "flex", flexDirection: "column", flex: 1, gap: 8 }}>
        <h3 style={{ fontSize: 17, fontWeight: 700, color: "var(--wc-navy)", margin: 0 }}>{name}</h3>
        <PhysioBadge qualification={physio.qualification} />
        <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: "var(--wc-green)" }}>
          {parseTherapyAreas(physio.therapy_areas || physio.specialization).join(" · ") || "Physiotherapy & Rehabilitation"}
        </p>
        <p style={{ margin: 0, fontSize: 12, color: "var(--wc-muted)" }}>
          {[
            physio.experience_years > 0 ? `${physio.experience_years}+ yrs experience` : "Experienced physiotherapist",
            place ? `📍 ${place}` : "📍 Chennai",
          ].join(" · ")}
        </p>
        {physio.bio && <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.5, color: "#475569" }}>{physio.bio}</p>}
        <div style={{ background: "var(--wc-sage)", border: "1px solid #86efac", borderRadius: 10, padding: "10px 12px" }}>
          <p style={{ margin: "0 0 4px", fontSize: 11, fontWeight: 700, letterSpacing: 0.3, color: "var(--wc-navy)" }}>
            {t("physioPage.feeLabel", "Visit / Consultation Fee (₹)")}
          </p>
          {showClinicFee && (
            <p style={{ margin: 0, fontWeight: 700, color: "var(--wc-navy)", fontSize: 14 }}>
              {sessionFeeLabel(physio, "clinic")} <span style={{ fontWeight: 500, fontSize: 12, color: "var(--wc-muted)" }}>clinic consultation</span>
            </p>
          )}
          {showVisitFee && (
            <p style={{ margin: showClinicFee ? "2px 0 0" : 0, fontWeight: 700, color: "var(--wc-navy)", fontSize: 14 }}>
              {sessionFeeLabel(physio, "home_visit")} <span style={{ fontWeight: 500, fontSize: 12, color: "var(--wc-muted)" }}>home visit</span>
            </p>
          )}
        </div>
        <div style={{ marginTop: "auto", paddingTop: 6 }}>
          <Link to={`/physiotherapists/${physio.id}`} style={{ display: "block", textAlign: "center", marginBottom: 8, fontSize: 13, fontWeight: 700, color: "var(--wc-teal)" }}>
            View profile
          </Link>
          <button className="ptl-btn" onClick={() => onBook(physio)}>{t("physioPage.bookBtn", "Book a Visit")}</button>
        </div>
      </div>
    </article>
  );
}

export default function Physiotherapists() {
  const { t } = useTranslation();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const categories = t("physioPage.categories", { returnObjects: true });
  const [list, setList] = useState([]);
  const [options, setOptions] = useState({ cities: [] });
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [retry, setRetry] = useState(0);
  const [booking, setBooking] = useState(null);

  const query = (p) => {
    const q = new URLSearchParams({ page: String(p) });
    Object.entries(filters).forEach(([k, v]) => v.trim() && q.set(k, v.trim()));
    return `/?${q}`;
  };

  useEffect(() => {
    window.scrollTo(0, 0);
    physioRequest("/?page_size=200").then((json) => {
      const rows = json.physiotherapists || [];
      const uniq = (k) => [...new Set(rows.map((r) => r[k]).filter(Boolean))].sort();
      setOptions({ cities: uniq("city") });
    }).catch(() => {});
  }, []);

  useEffect(() => {
    let stale = false;
    setLoading(true);
    setFailed(false);
    const timer = setTimeout(() => {
      physioRequest(query(1))
        .then((json) => {
          if (stale) return;
          setList(json.physiotherapists || []);
          setHasMore(!!json.has_more);
          setPage(1);
        })
        .catch(() => { if (!stale) { setList([]); setHasMore(false); setFailed(true); } })
        .finally(() => { if (!stale) setLoading(false); });
    }, filters.search ? 300 : 0);
    return () => { stale = true; clearTimeout(timer); };
  }, [filters, retry]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const json = await physioRequest(query(page + 1));
      setList((prev) => [...prev, ...(json.physiotherapists || [])]);
      setHasMore(!!json.has_more);
      setPage(page + 1);
    } catch { /* keep the current list */ }
    finally { setLoadingMore(false); }
  };

  const set = (k, v) => setFilters((f) => ({ ...f, [k]: v }));
  const toggleCategory = (id) => setFilters((f) => ({
    ...f, category: f.category === id ? "" : id, specialization: "",
  }));

  return (
    <div className="ptl">
      <style>{CSS}</style>
      <SEO title="Physiotherapy Home Visits & Rehab in Chennai" path="/physiotherapists" jsonLd={PHYSIO_JSONLD}
        description={PHYSIO_DESCRIPTION} keywords={PAGE_KEYWORDS.physiotherapists} />

      <section style={{ background: "linear-gradient(135deg,var(--wc-navy-deepest),var(--wc-navy) 60%,var(--wc-navy-deep))", padding: "60px 0 48px" }}>
        <div className="ptl-wrap">
          <p style={{ fontSize: 12, color: "var(--wc-green-pale)", margin: "0 0 14px" }}>
            <Link to="/" style={{ color: "rgba(255,255,255,.5)" }}>{t("doctorsPage.hero.breadcrumbHome")}</Link>
            {" / "}{t("physioPage.breadcrumbCurrent")}
          </p>
          <h1 style={{ fontFamily: "'Manrope',sans-serif", fontSize: "clamp(28px,5vw,50px)", color: "#fff", lineHeight: 1.1, margin: "0 0 10px" }}>
            {t("physioPage.title")} <span style={{ color: "var(--wc-green-lighter)" }}>{t("physioPage.titleHighlight")}</span>
          </h1>
          <p style={{ color: "rgba(255,255,255,.7)", maxWidth: 480, margin: "0 0 22px" }}>{t("physioPage.subtitle")}</p>
          <input value={filters.search} onChange={(e) => set("search", e.target.value)}
            placeholder={t("physioPage.searchPlaceholder")} aria-label={t("physioPage.searchPlaceholder")}
            style={{ width: "100%", maxWidth: 520, padding: "13px 16px", borderRadius: 12, border: "1px solid rgba(255,255,255,.25)",
              background: "#fff", fontFamily: "inherit", fontSize: 14 }} />
        </div>
      </section>

      <section className="ptl-wrap" aria-labelledby="ptl-cats-title" style={{ paddingTop: 24, paddingBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
          <h2 id="ptl-cats-title" style={{ fontFamily: "'Manrope',sans-serif", fontSize: "clamp(18px,2.4vw,22px)", fontWeight: 700, color: "var(--wc-navy)", margin: 0 }}>
            {t("physioPage.categoriesLabel")}
          </h2>
          {filters.category && (
            <button type="button" className="ptl-chip" onClick={() => set("category", "")}>{t("physioPage.clearCategory")}</button>
          )}
        </div>
        <div className="ptl-cats">
          {Array.isArray(categories) && categories.map((c, i) => {
            const id = PHYSIO_CATEGORIES[i];
            const on = filters.category === id;
            return (
              <button key={id} type="button" className={`ptl-cat${on ? " on" : ""}${id === "sports" ? " featured" : ""}`} aria-pressed={on} onClick={() => toggleCategory(id)}>
                <span className="ptl-cat-ic" aria-hidden="true">{c.icon}</span>
                <span className="ptl-cat-t">{c.title}</span>
                <span className="ptl-cat-d">{c.desc}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section style={{ background: "#fff", borderTop: "1px solid var(--wc-border)", borderBottom: "1px solid var(--wc-border)", padding: "12px 0" }}>
        <div className="ptl-wrap" style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
          {[{ id: "", label: "All Modes", icon: "🏃" }, ...PUBLIC_SESSION_TYPES].map((m) => (
            <button key={m.id} className={`ptl-chip${filters.mode === m.id ? " on" : ""}`} onClick={() => set("mode", m.id)}>
              {m.icon} {m.label}
            </button>
          ))}
          <select className="ptl-sel" aria-label="Therapy area" value={filters.specialization} onChange={(e) => setFilters((f) => ({ ...f, specialization: e.target.value, category: "" }))}>
            <option value="">{t("physioPage.allAreas")}</option>
            {PHYSIO_FILTER_OPTIONS.filter((o) => !o.group).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            <optgroup label="Pediatric Therapy">
              {PHYSIO_FILTER_OPTIONS.filter((o) => o.group === "Pediatric Therapy").map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </optgroup>
          </select>
          <select className="ptl-sel" aria-label="City" value={filters.city} onChange={(e) => set("city", e.target.value)}>
            <option value="">All Cities</option>
            {options.cities.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </section>

      <section className="ptl-wrap" style={{ paddingTop: 24, paddingBottom: 60 }}>
        <p style={{ fontSize: 13, color: "var(--wc-muted)", margin: "0 0 14px" }}>
          {loading ? t("physioPage.loading") : failed ? "" : t("physioPage.found", { count: list.length, plural: list.length !== 1 ? "s" : "" })}
        </p>
        {loading ? (
          <div className="ptl-grid">
            {[0, 1, 2].map((i) => <div key={i} className="ptl-skel" aria-hidden="true" />)}
          </div>
        ) : failed ? (
          <div style={{ textAlign: "center", padding: 40 }}>
            <h3 style={{ color: "var(--wc-navy)" }}>{t("physioPage.loadError")}</h3>
            <button className="ptl-chip" onClick={() => setRetry((r) => r + 1)}>Retry</button>
          </div>
        ) : list.length === 0 ? (
          <div style={{ textAlign: "center", padding: 40 }}>
            <div style={{ fontSize: 44 }}>🏃</div>
            <h3 style={{ color: "var(--wc-navy)", margin: "10px 0 6px" }}>{t("physioPage.noneFound")}</h3>
            <p style={{ color: "var(--wc-muted)", fontSize: 14 }}>{t("physioPage.tryDifferentSearch")}</p>
            <button className="ptl-chip" onClick={() => setFilters(EMPTY_FILTERS)}>Clear Filters</button>
          </div>
        ) : (
          <div className="ptl-grid">
            {list.map((p) => <PhysioCard key={p.id} physio={p} onBook={setBooking} />)}
          </div>
        )}
        {hasMore && !loading && (
          <div style={{ textAlign: "center", marginTop: 22 }}>
            <button className="ptl-chip" disabled={loadingMore} onClick={loadMore}>{loadingMore ? "Loading…" : t("physioPage.loadMore")}</button>
          </div>
        )}
      </section>

      <section className="ptl-wrap" aria-labelledby="ptl-cross-title" style={{ paddingBottom: 56 }}>
        <h2 id="ptl-cross-title" style={{ fontFamily: "'Manrope',sans-serif", fontSize: "clamp(20px,2.6vw,26px)", fontWeight: 700, color: "var(--wc-navy)", margin: "0 0 18px" }}>
          Related home care services
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(240px, 100%), 1fr))", gap: 16 }}>
          {CROSS_SERVICES.map((item) => (
            <article key={item.title} style={{ background: "#fff", border: "1px solid var(--wc-border)", borderRadius: 14, padding: 18 }}>
              <h3 style={{ fontFamily: "'Manrope',sans-serif", fontSize: 16, fontWeight: 700, color: "var(--wc-navy)", margin: "0 0 8px" }}>{item.title}</h3>
              <p style={{ fontSize: 13.5, lineHeight: 1.6, color: "var(--wc-muted)", margin: "0 0 12px" }}>{item.text}</p>
              <Link to={item.to} style={{ fontSize: 13.5, fontWeight: 700, color: "var(--wc-teal)" }}>{item.label}</Link>
            </article>
          ))}
        </div>
      </section>

      {booking && <PhysiotherapyBookingModal physio={booking} onClose={() => setBooking(null)} />}
    </div>
  );
}
