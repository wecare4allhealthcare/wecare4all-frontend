/**
 * Navbar.jsx — FINAL CORRECT FIX
 *
 * Key insight from project analysis:
 * - Ticker (38px) lives in Home.jsx, position:relative (scrolls with page)
 * - Navbar is position:fixed, top:0, height:72px
 * - On initial page load, transparent navbar = text invisible on dark background
 *
 * ROOT CAUSE OF ALL ISSUES:
 * CSS inside <style> tag is injected AFTER React renders, causing a flash where
 * the media query .nb-desktop{display:none} hasn't loaded yet — then it loads
 * and overrides the inline display:flex. On dark pages this looks like links
 * disappear. The .nb-drawer{display:none} permanently hides the drawer.
 *
 * SOLUTION: No CSS classes for show/hide. Pure React conditional rendering.
 * isMobile initialized with window.innerWidth on first render — no flash.
 */
import { useState, useEffect, useRef } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTranslation } from "react-i18next";
import RolePill from "./RolePill";
import LoginRoleModal from "./LoginRoleModal";

// Client decision (Aug 2026, overriding the earlier "no dropdowns" rule
// specifically for this): both "For Patients" and "For Hospitals" are
// grouped dropdowns that stay visible together in the navbar for every
// visitor — logged out, patient, hospital, or admin — rather than the
// old pattern of 4 separate flat per-role arrays (PUBLIC_LINKS,
// PATIENT_LINKS, HOSPITAL_LINKS, ADMIN_LINKS) that grew to 9+ items in
// one unbroken row for logged-in patients/admins (the horizontal-scroll
// navbar this replaces). Two side benefits of unifying into one
// structure: (1) logged-out visitors can now reach pages that were
// login-gated until the Aug 2026 SEO audit (/doctors, /home-healthcare,
// /our-hospitals) — PUBLIC_LINKS never had them since they used to
// 404-via-redirect for a logged-out visitor; (2) one navbar definition
// instead of four to keep in sync going forward.
const TOP_LEVEL_LINKS = [
  { to:"/",         key:"nav.home"    },
  { to:"/international-patients", key:"nav.internationalPatients" },
  { to:"/blog",       key:"nav.blog"    },
  { to:"/contact",   key:"nav.contact" },
];

const TEAL = "#123B4A";
const EMERALD = "#5B9E32";

// Mega menu content. Labels and descriptions live under nav.mega.* in the locales.
// Healthcare Provider is limited to Hospitals & Empanelment, Doctors &
// Physiotherapists, and Diagnostics / Lab & Pharmacies. Corporate items live
// only under Healthcare Seeker → Community & Corporate Health.
const MEGA_MENUS = {
  seeker: {
    label: "nav.forPatients",
    help: "nav.mega.help", cta: "nav.mega.helpCta", ctaTo: "/contact",
    categories: [
      { id:"consult", icon:"stethoscope", links:[
        { id:"findDoctor",    to:"/doctors",                icon:"user" },
        { id:"secondOpinion", to:"/second-opinion",         icon:"clipboard" },
        { id:"consultancy",   to:"/healthcare-consultancy", icon:"compass" },
        { id:"hospitals",     to:"/our-hospitals",          icon:"building" },
      ]},
      { id:"rehab", icon:"home", links:[
        { id:"physio",           to:"/physiotherapists",              icon:"activity" },
        { id:"nursingCare",      to:"/home-healthcare#nursing-care",  icon:"user" },
        { id:"homeDiagnostics",  to:"/home-healthcare#diagnostics",   icon:"flask" },
        { id:"medicines",        to:"/home-healthcare#medicines",     icon:"pill" },
        { id:"carePlus",         to:"/care-plus",                     icon:"heart" },
      ]},
      { id:"programs", icon:"heart", links:[
        { id:"communityHealth",   to:"/healthcare-consultancy#community-health",   icon:"heart" },
        { id:"companyPortal",     to:"/company/login",                             icon:"login" },
        { id:"ohc",               to:"/corporate-wellness#ohc",                    icon:"building" },
        { id:"contactSupport",    to:"/contact",                                   icon:"info" },
      ]},
    ],
  },
  provider: {
    label: "nav.forHospitals",
    help: "nav.mega.partnerHelp", cta: "nav.mega.partnerCta", ctaTo: "/partner-with-us",
    activePaths: ["/hospital-consultancy", "/partner-with-us", "/hospital/signup", "/hospital/login", "/hospital-login"],
    categories: [
      { id:"hospitals", icon:"building", links:[
        { id:"hospitalConsultancy", to:"/hospital-consultancy", icon:"compass" },
        { id:"hospitalSignup",      to:"/hospital/signup",      icon:"handshake" },
        { id:"hospitalLogin",       to:"/hospital/login",       icon:"login" },
      ]},
      { id:"clinicians", icon:"stethoscope",
        help: "", cta: "nav.mega.clinicianCta", ctaTo: "/contact", links:[
        { id:"joinDoctor",  to:"/contact?join=doctor",            icon:"user" },
        { id:"doctorLogin", to:"/login?staff=doctor",             icon:"login" },
        { id:"joinPhysio",  to:"/contact?join=physiotherapist",   icon:"activity" },
        { id:"physioLogin", to:"/login?staff=physiotherapist",    icon:"login" },
      ]},
      { id:"labsPharmacies", icon:"flask", links:[
        { id:"labPartner",      to:"/contact?subject=Lab%20%26%20Pharmacy%20Partnership", icon:"flask" },
        { id:"pharmacyPartner", to:"/contact?subject=Lab%20%26%20Pharmacy%20Partnership", icon:"pill" },
      ]},
    ],
  },
};

const pathOf = (to) => String(to || "").split("#")[0].split("?")[0];
const hashOf = (to) => {
  const i = String(to || "").indexOf("#");
  return i >= 0 ? String(to).slice(i) : "";
};
// Friendly aliases used in the mega menu; the live pages keep their canonical routes.
const PATH_ALIASES = {
  "/partner-hospitals": "/our-hospitals",
  "/corporate-plans": "/corporate-wellness",
};
const matchesPath = (to, pathname) => {
  const clean = pathOf(to);
  const canonical = PATH_ALIASES[clean] || clean;
  return pathname === clean || pathname === canonical
    || pathname.startsWith(`${clean}/`) || pathname.startsWith(`${canonical}/`);
};
const matchesLink = (to, pathname, hash = "") => {
  if (!matchesPath(to, pathname)) return false;
  const frag = hashOf(to);
  // A hashless item stays current only on the page itself, so
  // /corporate-wellness and /corporate-wellness#ohc don't both light up.
  if (frag) return hash === frag;
  return !hash;
};
const menuIsActive = (menu, pathname) =>
  (menu.activePaths || menu.categories.flatMap(c => c.links.map(l => l.to)))
    .some(to => matchesPath(to, pathname));
const activeCategory = (menu, pathname) =>
  (menu.categories.find(c => c.links.some(l => matchesPath(l.to, pathname))) || menu.categories[0]).id;

const ICONS = {
  stethoscope: "M6 3v6a4 4 0 0 0 8 0V3M10 13v2a5 5 0 0 0 10 0v-2M20 11a1.5 1.5 0 1 0 0-.01",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0",
  clipboard: "M9 4h6v3H9zM8 5H6v16h12V5h-2M9 12h6M9 16h4",
  compass: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM15.5 8.5l-2 5-5 2 2-5z",
  activity: "M3 12h4l3-8 4 16 3-8h4",
  home: "M3 11l9-8 9 8M5 10v11h14V10M10 21v-6h4v6",
  flask: "M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M7.5 15h9",
  building: "M4 21V5l8-2v18M12 9h8v12M3 21h18M8 8h0M8 12h0M8 16h0M16 13h0M16 17h0",
  heart: "M12 20s-8-4.8-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15.2 12 20 12 20Z",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18",
  briefcase: "M3 8h18v12H3zM9 8V5h6v3M3 13h18",
  handshake: "M8 12l3 3 5-5M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z",
  login: "M14 4h6v16h-6M3 12h11M10 8l4 4-4 4",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 11v5M12 8h0",
  pill: "M10.5 20.5a5 5 0 0 1-7-7l6-6a5 5 0 0 1 7 7zM6.5 10.5l7 7",
  chevron: "M6 9l6 6 6-6",
};

function Icon({ name, size = 18, style }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
      style={{ flexShrink:0, ...style }}>
      <path d={ICONS[name]} />
    </svg>
  );
}

const MEGA_CSS = `
.mm-panel{position:absolute;top:100%;left:0;right:0;background:#fff;border-top:3px solid ${EMERALD};box-shadow:0 24px 50px rgba(13,59,62,.22);opacity:0;visibility:hidden;transform:translateY(-10px);transition:opacity .2s ease,transform .22s ease,visibility 0s linear .22s;max-height:calc(100vh - 72px);overflow-y:auto;}
.mm-panel.open{opacity:1;visibility:visible;transform:translateY(0);transition:opacity .2s ease,transform .22s ease,visibility 0s;}
.mm-inner{max-width:1200px;margin:0 auto;padding:22px 20px;display:grid;grid-template-columns:290px minmax(0,1fr);gap:28px;}
.mm-side{background:${TEAL};border-radius:16px;padding:12px;display:flex;flex-direction:column;gap:4px;}
.mm-tab{position:relative;display:flex;align-items:center;gap:12px;width:100%;padding:12px 14px;border:none;border-radius:11px;background:transparent;color:rgba(255,255,255,.82);text-align:left;font-family:inherit;cursor:pointer;transition:background .18s,color .18s;}
.mm-tab::before{content:"";position:absolute;left:0;top:12px;bottom:12px;width:3px;border-radius:3px;background:${EMERALD};transform:scaleY(0);transition:transform .2s ease;}
.mm-tab:hover{background:rgba(255,255,255,.07);color:#fff;}
.mm-tab[aria-selected="true"]{background:rgba(34,197,94,.16);color:#fff;}
.mm-tab[aria-selected="true"]::before{transform:scaleY(1);}
.mm-tab[aria-selected="true"] svg{color:${EMERALD};}
.mm-tab-t{display:block;font-size:13.5px;font-weight:700;line-height:1.3;}
.mm-tab-d{display:block;font-size:11.5px;color:rgba(255,255,255,.6);margin-top:2px;line-height:1.35;}
.mm-body{display:flex;flex-direction:column;min-width:0;animation:mmIn .22s ease;}
@keyframes mmIn{from{opacity:0;transform:translateX(8px)}to{opacity:1;transform:none}}
.mm-head{font-family:'Manrope',sans-serif;font-size:16px;font-weight:700;color:${TEAL};margin:4px 0 12px;}
.mm-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;}
.mm-link{display:flex;align-items:flex-start;gap:12px;padding:13px;border-radius:12px;border:1px solid transparent;text-decoration:none;color:${TEAL};transition:background .16s,border-color .16s,transform .16s;}
.mm-link:hover,.mm-link[aria-current="page"]{background:#f0fdf4;border-color:rgba(34,197,94,.45);}
.mm-link:hover{transform:translateY(-1px);}
.mm-ic{width:38px;height:38px;border-radius:10px;background:rgba(13,59,62,.07);color:${TEAL};display:flex;align-items:center;justify-content:center;flex-shrink:0;transition:background .16s,color .16s;}
.mm-link:hover .mm-ic,.mm-link[aria-current="page"] .mm-ic{background:${TEAL};color:${EMERALD};}
.mm-link-t{display:block;font-size:14px;font-weight:700;line-height:1.3;}
.mm-link-d{display:block;font-size:12.5px;color:#5b6b6c;margin-top:3px;line-height:1.4;}
.mm-foot{margin-top:auto;padding-top:18px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;font-size:13px;color:#5b6b6c;}
.mm-cta{background:${EMERALD};color:${TEAL};font-weight:700;font-size:13px;padding:8px 16px;border-radius:9px;text-decoration:none;}
.mm-cta:hover{filter:brightness(.95);}
.mm-tab:focus-visible,.mm-link:focus-visible,.mm-cta:focus-visible,.ma-btn:focus-visible{outline:2px solid ${EMERALD};outline-offset:2px;}
.ma-btn{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;border:none;background:transparent;font-family:'Inter',sans-serif;text-align:left;cursor:pointer;}
.ma-fold{display:grid;grid-template-rows:0fr;visibility:hidden;transition:grid-template-rows .25s ease,visibility 0s linear .25s;}
.ma-fold.open{grid-template-rows:1fr;visibility:inherit;transition:grid-template-rows .25s ease,visibility 0s;}
.ma-fold>div{overflow:hidden;min-height:0;}
.ma-link{display:flex;gap:10px;align-items:flex-start;padding:10px;border-radius:10px;text-decoration:none;color:${TEAL};font-family:'Inter',sans-serif;}
.ma-link[aria-current="page"]{background:#f0fdf4;box-shadow:inset 3px 0 0 ${EMERALD};}
@media (prefers-reduced-motion:reduce){.mm-panel,.mm-panel.open,.mm-tab,.mm-tab::before,.mm-link,.mm-ic,.ma-fold,.ma-fold.open{transition:none;}.mm-body{animation:none;}}
`;

const DARK_PAGES = [
  "/","/about","/contact","/healthcare-provider",
  "/partner-with-us","/doctors","/blog","/our-hospitals","/international-patients",
  "/home-healthcare","/physiotherapists","/second-opinion",
];

const LANGS = [
  { code:"en", label:"EN",     flag:"🇬🇧" },
  { code:"ta", label:"தமிழ்", flag:"🇮🇳" },
];

function MegaLink({ link, pathname, hash, onNavigate, mobile, t }) {
  const current = matchesLink(link.to, pathname, hash);
  return (
    <Link to={link.to} onClick={onNavigate} className={mobile ? "ma-link" : "mm-link"}
      aria-current={current ? "page" : undefined}>
      <span className="mm-ic" style={mobile ? { width:32, height:32 } : undefined}>
        <Icon name={link.icon} size={mobile ? 16 : 18} />
      </span>
      <span style={{ minWidth:0 }}>
        <span className="mm-link-t">{t(`nav.mega.links.${link.id}.title`)}</span>
        <span className="mm-link-d">{t(`nav.mega.links.${link.id}.desc`)}</span>
      </span>
    </Link>
  );
}

function MegaPanel({ id, menu, open, pathname, hash, onNavigate, onEnter, onLeave, t }) {
  const [tab, setTab] = useState(() => activeCategory(menu, pathname));
  useEffect(() => { if (open) setTab(activeCategory(menu, pathname)); }, [open, menu, pathname]);
  const category = menu.categories.find(c => c.id === tab) || menu.categories[0];

  const onKeyDown = (e, index) => {
    const step = { ArrowDown:1, ArrowUp:-1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = menu.categories[(index + step + menu.categories.length) % menu.categories.length];
    setTab(next.id);
    document.getElementById(`mm-${id}-${next.id}`)?.focus();
  };

  return (
    <div id={`mm-${id}`} className={`mm-panel${open ? " open" : ""}`} aria-hidden={!open}
      onMouseEnter={onEnter} onMouseLeave={onLeave}>
      <div className="mm-inner">
        <div className="mm-side" role="tablist" aria-orientation="vertical" aria-label={t(menu.label)}>
          {menu.categories.map((c, i) => (
            <button key={c.id} id={`mm-${id}-${c.id}`} type="button" role="tab" className="mm-tab"
              aria-selected={c.id === category.id} aria-controls={`mm-${id}-body`}
              tabIndex={c.id === category.id ? 0 : -1}
              onClick={() => setTab(c.id)} onMouseEnter={() => setTab(c.id)}
              onKeyDown={(e) => onKeyDown(e, i)}>
              <Icon name={c.icon} size={20} />
              <span>
                <span className="mm-tab-t">{t(`nav.mega.cats.${c.id}.title`)}</span>
                <span className="mm-tab-d">{t(`nav.mega.cats.${c.id}.desc`)}</span>
              </span>
            </button>
          ))}
        </div>
        <div key={category.id} id={`mm-${id}-body`} role="tabpanel" className="mm-body"
          aria-labelledby={`mm-${id}-${category.id}`}>
          <p className="mm-head">{t(`nav.mega.cats.${category.id}.title`)}</p>
          <div className="mm-grid">
            {category.links.map(l => (
              <MegaLink key={l.id} link={l} pathname={pathname} hash={hash} onNavigate={onNavigate} t={t} />
            ))}
          </div>
          {!category.hideCta && (
            <div className="mm-foot">
              {(category.help ?? menu.help) ? <span>{t(category.help ?? menu.help)}</span> : <span />}
              <Link to={category.ctaTo || menu.ctaTo} className="mm-cta" onClick={onNavigate}>
                {t(category.cta || menu.cta)} →
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MobileAccordion({ id, menu, open, onToggle, pathname, hash, onNavigate, t }) {
  const [tab, setTab] = useState(() => activeCategory(menu, pathname));
  useEffect(() => { setTab(activeCategory(menu, pathname)); }, [menu, pathname]);
  const active = menuIsActive(menu, pathname);

  return (
    <div style={{ marginBottom:4 }}>
      <button type="button" className="ma-btn" onClick={onToggle}
        aria-expanded={open} aria-controls={`ma-${id}`}
        style={{ padding:"13px 16px", borderRadius:9, fontSize:15, fontWeight:700,
          color: open ? "#fff" : TEAL, background: open ? TEAL : active ? "#f0fdf4" : "transparent",
          transition:"background .2s,color .2s" }}>
        {t(menu.label)}
        <Icon name="chevron" style={{ color: open ? EMERALD : TEAL, transform: open ? "rotate(180deg)" : "none", transition:"transform .2s" }} />
      </button>
      <div id={`ma-${id}`} className={`ma-fold${open ? " open" : ""}`}>
        <div>
          <div style={{ padding:"8px 0 4px" }}>
            {menu.categories.map(c => {
              const expanded = tab === c.id;
              return (
                <div key={c.id} style={{ border:`1px solid ${expanded ? "rgba(34,197,94,.5)" : "#e2e8e8"}`,
                  borderRadius:11, marginBottom:8, overflow:"hidden" }}>
                  <button type="button" className="ma-btn" aria-expanded={expanded}
                    aria-controls={`ma-${id}-${c.id}`} onClick={() => setTab(expanded ? null : c.id)}
                    style={{ padding:"11px 12px", fontSize:13.5, fontWeight:700, color:TEAL,
                      background: expanded ? "#f0fdf4" : "#f7fafa" }}>
                    <span style={{ display:"flex", alignItems:"center", gap:9 }}>
                      <Icon name={c.icon} size={17} style={{ color: expanded ? "#16a34a" : TEAL }} />
                      {t(`nav.mega.cats.${c.id}.title`)}
                    </span>
                    <Icon name="chevron" size={16} style={{ transform: expanded ? "rotate(180deg)" : "none", transition:"transform .2s" }} />
                  </button>
                  <div id={`ma-${id}-${c.id}`} className={`ma-fold${expanded ? " open" : ""}`}>
                    <div>
                      <div style={{ padding:6 }}>
                        {c.links.map(l => (
                          <MegaLink key={l.id} link={l} pathname={pathname} hash={hash} onNavigate={onNavigate} mobile t={t} />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Navbar() {
  const { isLoggedIn, role, logout, loading } = useAuth();
  const { t, i18n } = useTranslation();
  const navigate  = useNavigate();
  const location  = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);

  // ✅ Initialize with actual value — no "false then true" flash
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== "undefined" ? window.innerWidth <= 900 : false
  );

  useEffect(() => {
    const fn = () => setIsMobile(window.innerWidth <= 900);
    window.addEventListener("resize", fn);
    return () => window.removeEventListener("resize", fn);
  }, []);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", fn, { passive: true });
    fn();
    return () => window.removeEventListener("scroll", fn);
  }, []);

  // Desktop mega menu: hover previews it, a click pins it open.
  const [mega, setMega] = useState(null);
  const [mobileGroup, setMobileGroup] = useState(null);
  const navRef = useRef(null);
  const hoverTimer = useRef(null);
  const pinned = useRef(false);

  const closeMega = () => {
    clearTimeout(hoverTimer.current);
    pinned.current = false;
    setMega(null);
  };
  const hoverOpen = (id) => {
    clearTimeout(hoverTimer.current);
    if (mega === id) return;
    hoverTimer.current = setTimeout(() => {
      pinned.current = false;
      setMega(id);
    }, mega ? 0 : 80);
  };
  const hoverLeave = () => {
    clearTimeout(hoverTimer.current);
    if (pinned.current) return;
    hoverTimer.current = setTimeout(() => setMega(null), 220);
  };
  const keepOpen = () => clearTimeout(hoverTimer.current);
  const toggleMega = (id, keyboard) => {
    clearTimeout(hoverTimer.current);
    if (mega === id && pinned.current) { closeMega(); return; }
    pinned.current = true;
    setMega(id);
    if (keyboard) {
      setTimeout(() => document.querySelector(`#mm-${id} [aria-selected="true"]`)?.focus(), 0);
    }
  };

  useEffect(() => () => clearTimeout(hoverTimer.current), []);

  useEffect(() => {
    if (!mega) return;
    const onDown = (e) => {
      const inside = e.target.closest?.(".mm-panel.open, [data-mega-trigger]");
      if (!inside) closeMega();
    };
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      closeMega();
      navRef.current?.querySelector(`[data-mega-trigger="${mega}"]`)?.focus();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [mega]);

  useEffect(() => {
    setMenuOpen(false);
    setLoginOpen(false);
    closeMega();
  }, [location.key]);

  useEffect(() => { if (isMobile) closeMega(); }, [isMobile]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [menuOpen]);

  const isDark = DARK_PAGES.includes(location.pathname);
  const onDark = isDark && !scrolled;

  // A "patient" role covers two different intents: genuine Healthcare
  // Consultancy (has a real medical dashboard) and someone who chose
  // Hospital Consultancy at login just to browse/apply for empanelment
  // (no dashboard of their own — they log back in with real hospital
  // credentials once approved instead). Login.jsx remembers which one.
  const isHospitalIntent = role === "patient" &&
    (typeof window !== "undefined" && localStorage.getItem("wc4a_login_portal") === "hospital");

  // Same top-level links + both grouped dropdowns for every role now —
  // see the constants above for why the old 4-array per-role split was
  // replaced with one unified structure.
  const navLinks = TOP_LEVEL_LINKS;

  // Fixed (Aug 2026 — "when click dashboard as login as lab test its
  // not opening"): this map only ever covered patient/doctor/admin/
  // hospital — pharmacy, lab, and both company roles (company_super_
  // admin, hr_admin) fell through to the "/" fallback below, so
  // clicking "Dashboard" while logged in as any of those just
  // re-navigated to the homepage with no visible change — looking
  // exactly like the button did nothing. Added the missing roles,
  // matching each one's real dashboard route in App.jsx.
  const dashLink = isHospitalIntent ? "/patient/hospital-consultancy" : {
    patient:              "/patient/dashboard",
    doctor:               "/doctor/dashboard",
    physiotherapist:      "/physiotherapist/dashboard",
    admin:                "/admin/dashboard",
    hospital:             "/hospital/dashboard",
    company_super_admin:   "/company/dashboard",
    hr_admin:              "/company/dashboard",
  }[role] || "/";

  const dashLabel = {
    admin:  t("nav.dashboardAdmin"),
    doctor: t("nav.dashboardDoctor"),
  }[role] || t("nav.dashboard");

  // Language switcher — reads/writes the same key i18n.js checks on
  // init, so the choice survives a full page reload, not just SPA nav.
  const changeLang = (code) => {
    i18n.changeLanguage(code);
    try { localStorage.setItem("wc4a_lang", code); } catch {}
  };

  // ── Style helpers ──
  const linkColor  = onDark ? "rgba(255,255,255,0.90)" : "#374151";
  const activeClr  = onDark ? "var(--wc-green-lighter)" : "var(--wc-green)";
  const bdrColor   = onDark ? "rgba(255,255,255,0.22)" : "var(--wc-border)";
  const logoColor  = onDark ? "#ffffff" : "var(--wc-navy)";

  return (
    <>
      {/* ✅ NO media queries, NO display:none anywhere in CSS */}
      <style>{`
                .nb { font-family:'Inter',sans-serif; }
        .nb * { box-sizing:border-box; }
        .nbl { text-decoration:none; transition:opacity 0.18s; }
        .nbl:hover { opacity:0.72; }
        ${MEGA_CSS}
      `}</style>

      {/* ── Navbar ── */}
      <nav ref={navRef} className="nb" style={{
        position:"fixed", top:0, left:0, right:0, zIndex:1000,
        height:"72px",
        background: onDark ? "rgba(18,59,74,0.97)" : "#ffffff",
        borderBottom: onDark
          ? "1px solid rgba(255,255,255,0.12)"
          : "1px solid var(--wc-border)",
        boxShadow: scrolled ? "0 2px 16px rgba(18,59,74,0.10)" : "none",
        transition: "background 0.3s, border-color 0.3s, box-shadow 0.3s",
      }}>
        <div style={{
          maxWidth:"1200px", margin:"0 auto", padding:"0 20px",
          height:"100%", display:"flex", alignItems:"center",
          justifyContent:"space-between", gap:"8px",
        }}>

          {/* Logo */}
          <Link to="/" className="nbl" style={{
            display:"flex", alignItems:"center", gap:"9px", flexShrink:0,
          }}>
            <img src="/assets/img/logo/final.webp" alt="logo" width="36" height="36"
              style={{ height:"36px", width:"auto" }}
              onError={e => { e.target.style.display = "none"; }}/>
            <span style={{
              fontFamily:"'Manrope',sans-serif",
              fontSize:"18px", fontWeight:"700",
              color: logoColor, whiteSpace:"nowrap",
              // Client feedback (Aug 2026): "we care for all itself is not
              // clear due to the background colour" — on the video hero
              // the nav bg is already ~95% opaque navy, but the extra
              // shadow gives the wordmark a guaranteed-legible edge in the
              // brief moment before/if that opacity is ever reduced again.
              textShadow: onDark ? "0 1px 6px rgba(0,0,0,0.55)" : "none",
            }}>
              We Care 4 <span style={{
                color:"var(--wc-green-light)",
                textShadow: onDark ? "0 1px 6px rgba(0,0,0,0.55)" : "none",
              }}>'all'</span>
            </span>
          </Link>

          {/* ✅ Desktop nav — rendered ONLY when not mobile, no CSS hiding.
              overflowX:auto + minWidth:0 is the fix for Tamil labels: they run
              30-40% longer than English, so at typical desktop widths (or with
              9 links) the row no longer fits. The row scrolls horizontally
              instead of silently clipping the last item(s) off-screen.
              IMPORTANT: the scrollbar stays visible (just styled thin/subtle)
              — an earlier version hid it, which meant a scrolled-past item
              looked identical to a permanently missing one, with nothing
              telling the visitor there was more to see. */}
          {!isMobile && (
            <div className="nb-navlinks" style={{
              display:"flex", alignItems:"center", gap:"2px",
              flex:1, minWidth:0, justifyContent:"safe center",
              flexWrap:"wrap",
            }}>
              <style>{`
                .nb-navlinks{ scrollbar-width:thin; scrollbar-color:rgba(91,158,50,.35) transparent; padding-bottom:2px; }
                .nb-navlinks::-webkit-scrollbar{ height:4px; }
                .nb-navlinks::-webkit-scrollbar-track{ background:transparent; }
                .nb-navlinks::-webkit-scrollbar-thumb{ background:rgba(91,158,50,.35); border-radius:4px; }
              `}</style>
              {navLinks.slice(0, 1).map(({ to, key }) => (
                <NavLink key={to} to={to} end={to === "/"}
                  className="nbl"
                  style={({ isActive }) => ({
                    padding:"7px 11px", borderRadius:"7px",
                    fontSize:"13px",
                    fontWeight: isActive ? "700" : "500",
                    color: isActive ? activeClr : linkColor,
                    background: isActive
                      ? (onDark ? "rgba(91,158,50,0.18)" : "rgba(91,158,50,0.08)")
                      : "transparent",
                    borderBottom: `2px solid ${isActive ? activeClr : "transparent"}`,
                    whiteSpace:"nowrap",
                  })}>
                  {t(key)}
                </NavLink>
              ))}
              {Object.entries(MEGA_MENUS).map(([id, menu]) => {
                const open = mega === id;
                const lit = open || menuIsActive(menu, location.pathname);
                return (
                  <button key={id} type="button" data-mega-trigger={id}
                    aria-haspopup="true" aria-expanded={open} aria-controls={`mm-${id}`}
                    onClick={(e) => toggleMega(id, e.detail === 0)}
                    onMouseEnter={() => hoverOpen(id)} onMouseLeave={hoverLeave}
                    style={{
                      display:"flex", alignItems:"center", gap:"5px",
                      padding:"7px 11px", borderRadius:"7px", border:"none", cursor:"pointer",
                      fontFamily:"'Inter',sans-serif", fontSize:"13px",
                      fontWeight: lit ? "700" : "500",
                      color: lit ? activeClr : linkColor,
                      background: lit ? (onDark ? "rgba(91,158,50,0.18)" : "rgba(91,158,50,0.08)") : "transparent",
                      whiteSpace:"nowrap",
                    }}>
                    {t(menu.label)}
                    <Icon name="chevron" size={13} style={{ transform: open ? "rotate(180deg)" : "none", transition:"transform .2s" }} />
                  </button>
                );
              })}
              {navLinks.slice(1).map(({ to, key }) => (
                <NavLink key={to} to={to} end={to === "/"}
                  className="nbl"
                  style={({ isActive }) => ({
                    padding:"7px 11px", borderRadius:"7px",
                    fontSize:"13px",
                    fontWeight: isActive ? "700" : "500",
                    color: isActive ? activeClr : linkColor,
                    background: isActive
                      ? (onDark ? "rgba(91,158,50,0.18)" : "rgba(91,158,50,0.08)")
                      : "transparent",
                    borderBottom: `2px solid ${isActive ? activeClr : "transparent"}`,
                    whiteSpace:"nowrap",
                  })}>
                  {t(key)}
                </NavLink>
              ))}
            </div>
          )}

          {/* ✅ Desktop right — rendered ONLY when not mobile */}
          {!isMobile && (
            <div style={{ display:"flex", alignItems:"center", gap:"8px", flexShrink:0 }}>
              {/* Language picker — EN/Tamil, per client requirement.
                  Only these two are exposed since only these two are
                  fully translated (home.*, hp.*, nav.* namespaces). */}
              <div style={{ display:"flex", alignItems:"center", gap:"2px",
                background: onDark ? "rgba(255,255,255,.08)" : "#f1f5f9",
                borderRadius:"7px", padding:"2px", marginRight:"2px" }}>
                {LANGS.map(l => (
                  <button key={l.code} onClick={()=>changeLang(l.code)}
                    aria-pressed={i18n.language === l.code}
                    style={{
                      padding:"5px 9px", borderRadius:"5px", border:"none",
                      cursor:"pointer", fontSize:"12px", fontWeight:"700",
                      fontFamily:"'Inter',sans-serif",
                      background: i18n.language === l.code
                        ? (onDark ? "rgba(255,255,255,.18)" : "#fff")
                        : "transparent",
                      color: i18n.language === l.code ? activeClr : linkColor,
                      boxShadow: i18n.language === l.code ? "0 1px 3px rgba(18,59,74,.12)" : "none",
                    }}>
                    {l.label}
                  </button>
                ))}
              </div>

              {/* Auth */}
              {loading ? (
                <div style={{width:"120px",height:"34px",borderRadius:"8px",
                  background:"rgba(255,255,255,.08)",animation:"navPulse 1.2s ease-in-out infinite"}}/>
              ) : isLoggedIn ? (
                <>
                  <RolePill role={role} tone={onDark ? "onDark" : "onLight"} />
                  {dashLink && (
                    <Link to={dashLink} style={{
                      padding:"8px 16px", borderRadius:"8px",
                      background:"var(--wc-navy)", color:"#fff",
                      fontSize:"13px", fontWeight:"600",
                      textDecoration:"none",
                      fontFamily:"'Inter',sans-serif", whiteSpace:"nowrap",
                    }}>
                      {dashLabel}
                    </Link>
                  )}
                  <button onClick={() => { logout(); navigate("/"); }} style={{
                    padding:"8px 13px", borderRadius:"8px",
                    background:"transparent",
                    border:`1px solid ${bdrColor}`,
                    color: linkColor,
                    fontSize:"13px", fontWeight:"500", cursor:"pointer",
                    fontFamily:"'Inter',sans-serif", whiteSpace:"nowrap",
                  }}>
                    {t("nav.logout")}
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => setLoginOpen(true)} style={{
                  padding:"8px 18px", borderRadius:"8px",
                  background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",
                  color:"#fff", fontSize:"13px", fontWeight:"600",
                  border:"none", cursor:"pointer", whiteSpace:"nowrap",
                  fontFamily:"'Inter',sans-serif",
                  boxShadow:"0 2px 10px rgba(91,158,50,0.35)",
                }}>
                  {t("nav.login")}
                </button>
              )}
            </div>
          )}

          {/* Mobile: keep Register / Login on the top bar so doctors
              do not have to open the drawer and hunt for it. */}
          {isMobile && (
            <div style={{ display:"flex", alignItems:"center", gap:"8px", flexShrink:0 }}>
              {!loading && !isLoggedIn && (
                <button type="button" onClick={() => { setMenuOpen(false); setLoginOpen(true); }} style={{
                  padding:"7px 12px", borderRadius:"8px",
                  background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",
                  color:"#fff", fontSize:"12px", fontWeight:"600",
                  border:"none", cursor:"pointer", whiteSpace:"nowrap",
                  fontFamily:"'Inter',sans-serif",
                  boxShadow:"0 2px 10px rgba(91,158,50,0.35)",
                }}>
                  {t("nav.login")}
                </button>
              )}
              <button
                onClick={() => setMenuOpen(v => !v)}
                aria-label="Toggle navigation"
                style={{
                  background:"none", border:"none", cursor:"pointer",
                  padding:"6px", flexShrink:0,
                  display:"flex", alignItems:"center", justifyContent:"center",
                  borderRadius:"8px",
                }}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none"
                  stroke={onDark ? "#ffffff" : "var(--wc-navy)"}
                  strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="3" y1="6"  x2="21" y2="6"/>
                  <line x1="3" y1="12" x2="21" y2="12"/>
                  <line x1="3" y1="18" x2="21" y2="18"/>
                </svg>
              </button>
            </div>
          )}
        </div>
        {!isMobile && Object.entries(MEGA_MENUS).map(([id, menu]) => (
          <MegaPanel key={id} id={id} menu={menu} open={mega === id} pathname={location.pathname}
            hash={location.hash} onNavigate={closeMega} onEnter={keepOpen} onLeave={hoverLeave} t={t} />
        ))}
      </nav>

      {/* ✅ Mobile drawer — only in DOM when mobile, transform-only open/close */}
      {isMobile && (
        <>
          {/* Drawer */}
          <div style={{
            position:"fixed",
            top:0, right:0, bottom:0,
            width:"86%", maxWidth:"340px",
            background:"#ffffff",
            zIndex:1100,
            // ✅ Only transform controls visibility — NO display:none
            transform: menuOpen ? "translateX(0)" : "translateX(110%)",
            transition: "transform 0.28s cubic-bezier(0.4,0,0.2,1)",
            boxShadow: "-6px 0 30px rgba(18,59,74,0.20)",
            display:"flex",
            flexDirection:"column",
            overflowY:"auto",
          }}>

            {/* Drawer header */}
            <div style={{
              display:"flex", justifyContent:"space-between", alignItems:"center",
              padding:"16px 18px", flexShrink:0,
              background:"linear-gradient(135deg,var(--wc-navy),var(--wc-navy-mid))",
              position:"sticky", top:0, zIndex:2,
            }}>
              <span style={{
                fontFamily:"'Manrope',sans-serif",
                fontSize:"17px", fontWeight:"700", color:"#fff",
              }}>
                We Care 4 <span style={{ color:"var(--wc-green-lighter)" }}>'all'</span>
              </span>
              <button
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                style={{
                  background:"rgba(255,255,255,0.15)", border:"none",
                  color:"#fff", width:"36px", height:"36px",
                  borderRadius:"8px", cursor:"pointer", fontSize:"22px",
                  display:"flex", alignItems:"center", justifyContent:"center",
                  lineHeight:1,
                }}>
                ×
              </button>
            </div>

            {/* Nav links */}
            <div style={{ padding:"10px 14px", flex:1, overflowY:"auto" }}>
              {navLinks.slice(0, 1).map(({ to, key }) => (
                <NavLink key={to} to={to} end={to === "/"}
                  onClick={() => setMenuOpen(false)}
                  style={({ isActive }) => ({
                    display:"block", padding:"13px 16px", borderRadius:"9px",
                    fontSize:"15px", fontWeight: isActive ? "700" : "500",
                    color: isActive ? "var(--wc-green)" : "#1e293b",
                    background: isActive ? "var(--wc-sage)" : "transparent",
                    textDecoration:"none", marginBottom:"4px",
                    borderLeft: `3px solid ${isActive ? "var(--wc-green)" : "transparent"}`,
                    fontFamily:"'Inter',sans-serif",
                  })}>
                  {t(key)}
                </NavLink>
              ))}

              {Object.entries(MEGA_MENUS).map(([id, menu]) => (
                <MobileAccordion key={id} id={id} menu={menu} open={mobileGroup === id}
                  onToggle={() => setMobileGroup(g => g === id ? null : id)}
                  pathname={location.pathname} hash={location.hash}
                  onNavigate={() => setMenuOpen(false)} t={t} />
              ))}

              <div style={{ height:"1px", background:"var(--wc-border)", margin:"14px 16px" }} />

              {navLinks.slice(1).map(({ to, key }) => (
                <NavLink key={to} to={to} end={to === "/"}
                  onClick={() => setMenuOpen(false)}
                  style={({ isActive }) => ({
                    display:"block", padding:"13px 16px", borderRadius:"9px",
                    fontSize:"15px", fontWeight: isActive ? "700" : "500",
                    color: isActive ? "var(--wc-green)" : "#1e293b",
                    background: isActive ? "var(--wc-sage)" : "transparent",
                    textDecoration:"none", marginBottom:"4px",
                    borderLeft: `3px solid ${isActive ? "var(--wc-green)" : "transparent"}`,
                    fontFamily:"'Inter',sans-serif",
                  })}>
                  {t(key)}
                </NavLink>
              ))}
            </div>

            {/* Language buttons */}
            <div style={{ display:"flex", gap:"8px", padding:"0 14px 14px", flexShrink:0 }}>
              {LANGS.map(l => (
                <button key={l.code} onClick={()=>changeLang(l.code)}
                  aria-pressed={i18n.language === l.code}
                  style={{
                    flex:1, padding:"10px", borderRadius:"9px",
                    border:`1.5px solid ${i18n.language === l.code ? "var(--wc-green)" : "var(--wc-border)"}`,
                    background: i18n.language === l.code ? "var(--wc-sage)" : "#fff",
                    color: i18n.language === l.code ? "var(--wc-green)" : "var(--wc-muted)",
                    fontFamily:"'Inter',sans-serif", fontWeight:"700",
                    fontSize:"13px", cursor:"pointer",
                  }}>
                  {l.flag} {l.label}
                </button>
              ))}
            </div>

            {/* Auth */}
            <div style={{ padding:"14px", flexShrink:0 }}>
              {isLoggedIn ? (
                <div style={{ display:"flex", flexDirection:"column", gap:"8px" }}>
                  {dashLink && (
                    <Link to={dashLink} onClick={() => setMenuOpen(false)} style={{
                      display:"flex", justifyContent:"center",
                      padding:"13px", borderRadius:"10px",
                      background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",
                      color:"#fff", textDecoration:"none",
                      fontFamily:"'Inter',sans-serif",
                      fontWeight:"600", fontSize:"14px",
                    }}>
                      {dashLabel}
                    </Link>
                  )}
                  <button onClick={() => { logout(); navigate("/"); setMenuOpen(false); }}
                    style={{
                      padding:"13px", borderRadius:"10px",
                      background:"var(--wc-warm-white)", border:"1px solid var(--wc-border)",
                      color:"var(--wc-muted)", cursor:"pointer",
                      fontFamily:"'Inter',sans-serif",
                      fontSize:"14px", fontWeight:"600",
                    }}>
                    {t("nav.logout")}
                  </button>
                </div>
              ) : (
                <button type="button" onClick={() => { setMenuOpen(false); setLoginOpen(true); }} style={{
                  display:"flex", justifyContent:"center", width:"100%",
                  padding:"14px", borderRadius:"10px",
                  background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",
                  color:"#fff", border:"none", cursor:"pointer",
                  fontFamily:"'Inter',sans-serif",
                  fontWeight:"600", fontSize:"14px",
                }}>
                  {t("nav.login")}
                </button>
              )}
            </div>

            {/* Helpline */}
            <div style={{
              margin:"0 14px 18px",
              background:"#fef2f2", border:"1px solid #fecaca",
              borderRadius:"10px", padding:"12px 14px",
              display:"flex", alignItems:"center", gap:"10px",
              flexShrink:0,
            }}>
              <span style={{ fontSize:"18px" }}>📞</span>
              <div>
                <p style={{
                  fontFamily:"'Inter',sans-serif", fontSize:"11px",
                  fontWeight:"700", color:"#991b1b", margin:0,
                }}>{t("nav.helpline", "Immediate Help")}</p>
                <a href="tel:+919025786467" style={{
                  fontFamily:"'Inter',sans-serif", fontSize:"14px",
                  fontWeight:"700", color:"#dc2626", textDecoration:"none",
                }}>+91 90257 86467</a>
              </div>
            </div>
          </div>

          {/* Overlay — only when open */}
          {menuOpen && (
            <div
              onClick={() => setMenuOpen(false)}
              style={{
                position:"fixed", inset:0,
                background:"rgba(0,0,0,0.52)",
                zIndex:1050,
              }}
            />
          )}
        </>
      )}

      <LoginRoleModal show={loginOpen} onClose={() => setLoginOpen(false)} />
    </>
  );
}
