/**
 * admin/Dashboard.jsx — Phase D: Analytics + Export + Notifications
 * ADDED:
 * 1. Revenue chart (monthly bar chart — pure CSS, no library needed)
 * 2. Appointment trend chart
 * 3. CSV export for appointments
 * 4. Bulk email/SMS notification to patients
 * 5. Analytics section added to NAV
 * 6. Mobile bottom tab bar (from Fix 4)
 */

import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useTranslation } from "react-i18next";
import NotificationBell from "../../components/NotificationBell";
import RolePill from "../../components/RolePill";
import { adminFetch, API } from "./dashboard/shared";
import NotificationModal      from "./dashboard/NotificationModal";
import Announcements          from "./dashboard/Announcements";
import LiveFeed                from "./dashboard/LiveFeed";
import Analytics                from "./dashboard/Analytics";
import Overview                  from "./dashboard/Overview";
import Appointments               from "./dashboard/Appointments";
import Doctors                     from "./dashboard/Doctors";
import Physiotherapists             from "./dashboard/Physiotherapists";
import PhysiotherapyBookings        from "./dashboard/PhysiotherapyBookings";
import DoctorLeaveOverview          from "./dashboard/DoctorLeaveOverview";
import Empanelments                  from "./dashboard/Empanelments";
import Hospitals                      from "./dashboard/Hospitals";
import Companies                      from "./dashboard/Companies";
import Reviews                         from "./dashboard/Reviews";
import Contacts                         from "./dashboard/Contacts";
import SecondOpinions                   from "./dashboard/SecondOpinions";
import Patients                          from "./dashboard/Patients";
import FlaggedAccounts                    from "./dashboard/FlaggedAccounts";
import ConsentRecords                     from "./dashboard/ConsentRecords";
import Payouts                            from "./dashboard/Payouts";
import Refunds                             from "./dashboard/Refunds";
import AdminChatEmbed                       from "./dashboard/AdminChatEmbed";
import Specialties                           from "./dashboard/Specialties";
import ManualReviews                          from "./dashboard/ManualReviews";
import Testimonials                           from "./dashboard/Testimonials";
import UpgradeRequests                        from "./dashboard/UpgradeRequests";
import HomeHealthcareServices                  from "./dashboard/HomeHealthcareServices";
import BlogPosts                                from "./dashboard/BlogPosts";
import MedicineDeliveryOrders                   from "./dashboard/MedicineDeliveryOrders";
import FamilyPlans                                from "./dashboard/FamilyPlans";
import PaymentVerifications                       from "./dashboard/PaymentVerifications";
import TwoFactorSettings                          from "../../components/TwoFactorSettings";

function AdminChangePassword({ token }) {
  const [current, setCurrent] = useState("");
  const [next, setNext]       = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving]   = useState(false);
  const [msg, setMsg]         = useState(null); // { type: "ok"|"err", text }

  const submit = async (e) => {
    e.preventDefault();
    setMsg(null);
    if (next.length < 8) return setMsg({ type: "err", text: "New password must be at least 8 characters." });
    if (next !== confirm) return setMsg({ type: "err", text: "New password and confirmation don't match." });

    setSaving(true);
    try {
      const res = await adminFetch(`${API}/admin/change-password`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ current_password: current, new_password: next }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        setMsg({ type: "ok", text: "Password updated successfully." });
        setCurrent(""); setNext(""); setConfirm("");
      } else {
        setMsg({ type: "err", text: json.detail || "Couldn't update password." });
      }
    } catch {
      setMsg({ type: "err", text: "Network error — please try again." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} style={{background:"#fff",border:"1px solid var(--wc-border)",borderRadius:"14px",
      padding:"20px",marginBottom:"24px",maxWidth:"420px"}}>
      <h3 style={{fontFamily:"'Manrope',sans-serif",fontSize:"20px",
        color:"var(--wc-navy)",margin:"0 0 14px"}}>Change Password</h3>

      <label style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",fontWeight:600,
        color:"#475569",display:"block",marginBottom:"4px"}}>Current password</label>
      <input type="password" required value={current} onChange={e=>setCurrent(e.target.value)}
        className="ad-inp" style={{marginBottom:"12px"}} />

      <label style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",fontWeight:600,
        color:"#475569",display:"block",marginBottom:"4px"}}>New password</label>
      <input type="password" required minLength={8} value={next} onChange={e=>setNext(e.target.value)}
        className="ad-inp" style={{marginBottom:"12px"}} />

      <label style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",fontWeight:600,
        color:"#475569",display:"block",marginBottom:"4px"}}>Confirm new password</label>
      <input type="password" required value={confirm} onChange={e=>setConfirm(e.target.value)}
        className="ad-inp" style={{marginBottom:"14px"}} />

      {msg && (
        <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",fontWeight:600,marginBottom:"12px",
          color: msg.type==="ok" ? "var(--wc-green)" : "#dc2626"}}>{msg.text}</p>
      )}

      <button type="submit" disabled={saving}
        style={{padding:"10px 20px",borderRadius:"9px",background:"var(--wc-green)",border:"none",
          color:"#fff",fontFamily:"'Inter',sans-serif",fontSize:"13px",fontWeight:600,
          cursor:saving?"default":"pointer",opacity:saving?0.7:1}}>
        {saving ? "Saving…" : "Update Password"}
      </button>
    </form>
  );
}

function AdminSecurity({ token }) {
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const res = await adminFetch(`${API}/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
      const json = await res.json();
      if (res.ok) setEnabled(!!json.totp_enabled);
    } catch {}
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  if (loading) return <p style={{fontFamily:"'Inter',sans-serif",color:"#6b7688"}}>Loading…</p>;
  return (
    <div>
      <AdminChangePassword token={token} />
      <TwoFactorSettings apiBase="/auth/2fa" token={token} enabled={enabled} onChanged={load} />
    </div>
  );
}

const G = `
.ad{font-family:'Inter',sans-serif;color:var(--wc-charcoal);background:var(--wc-page-bg);min-height:100vh;}
.ad *{box-sizing:border-box;}
.ad h1,.ad h2,.ad h3{font-family:'Manrope',sans-serif;}
@keyframes spin{to{transform:rotate(360deg)}}
.spin{width:28px;height:28px;border:3px solid var(--wc-border);border-top:3px solid var(--wc-green);
  border-radius:50%;animation:spin .8s linear infinite;margin:0 auto;}
/* Desktop Sidebar */
.ad-sidebar{position:fixed;left:0;top:0;bottom:0;width:220px;
  background:linear-gradient(180deg,var(--wc-navy-deepest),var(--wc-navy));
  z-index:100;overflow-y:auto;display:flex;flex-direction:column;}
.ad-sidebar::-webkit-scrollbar{width:3px}
.ad-sidebar::-webkit-scrollbar-thumb{background:var(--wc-green);border-radius:3px}
/* overflow-x:hidden added (Aug 2026 responsive audit) — Patients.jsx's
   filter-tabs row was missing flexWrap (fixed in that file directly),
   but that turned out to be a symptom of a broader pattern: any single
   un-wrapped flex row anywhere in the 21 admin sub-pages can stretch
   this whole content area wider than the viewport, making every
   correctly-wrapped element below it LOOK squeezed into a narrow left
   column with a large empty area to the right — because the real bug
   is the page itself being wider than the screen, not those elements
   individually. This is a defensive backstop for any other instance of
   the same mistake this audit didn't specifically find and fix. */
.ad-content{margin-left:220px;padding:24px;padding-bottom:80px;overflow-x:hidden;}
/* Card action rows: wrap on every viewport so buttons stay visible.
   Horizontal touch-scroll is the fallback if a row is still wider than
   the card (mobile admin screenshots, Dec 2026). */
.ad-card-actions,.admin-row-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center;
  width:100%;max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch;
  padding-bottom:2px;}
@media(min-width:700px){
  .ad-card-actions,.admin-row-actions{width:auto;max-width:none;overflow-x:visible;}
}
@media(max-width:699px){
  .ad-modal-grid{grid-template-columns:1fr!important;}
  .ad-emp-row{flex-direction:column!important;gap:2px;}
  .ad-emp-row > div:first-child{width:auto!important;}
}
.nav-item{display:flex;align-items:center;gap:10px;padding:12px 20px;
  font-family:'Inter',sans-serif;font-size:13px;font-weight:500;
  color:rgba(255,255,255,.58);cursor:pointer;transition:all .2s;
  border-left:3px solid transparent;text-decoration:none;border:none;
  background:transparent;width:100%;text-align:left;}
.nav-badge{margin-left:auto;min-width:18px;height:18px;padding:0 5px;border-radius:999px;
  background:#dc2626;color:#fff;font-size:10px;font-weight:700;display:inline-flex;
  align-items:center;justify-content:center;line-height:1;}
.tab-badge{position:absolute;top:2px;right:8px;min-width:14px;height:14px;padding:0 3px;
  border-radius:999px;background:#dc2626;color:#fff;font-size:9px;font-weight:700;
  display:inline-flex;align-items:center;justify-content:center;line-height:1;}
.nav-item:hover{color:#fff;background:rgba(255,255,255,.07);}
.nav-item.active{color:var(--wc-green-pale);border-left:3px solid var(--wc-green);background:rgba(91,158,50,.12);}
/* Mobile bottom bar */
@media(max-width:699px){
  .ad-sidebar{display:none!important;}
  .ad-content{margin-left:0!important;padding:14px 12px calc(90px + env(safe-area-inset-bottom,0px))!important;}
  .ad-bottom-bar{display:flex!important;}
  .stat-grid-8{grid-template-columns:repeat(2,1fr)!important;}
}
@media(min-width:700px) and (max-width:860px){
  .ad-sidebar{width:64px;}
  .nav-label{display:none!important;}
  .ad-content{margin-left:64px;}
}
/* Mobile bottom bar — 21 tabs no longer fit as equal-width flex:1 items,
   and Tamil labels are 30-40%+ longer than English, which was pushing
   labels past their box and making them look "hidden"/cut off. Instead of
   squeezing everything to fit, the bar now scrolls horizontally with each
   tab keeping a fixed min-width, so labels stay fully readable. */
.ad-bottom-bar{display:none;position:fixed;bottom:0;left:0;right:0;
  background:var(--wc-navy);border-top:1px solid rgba(255,255,255,.12);
  z-index:200;height:calc(60px + env(safe-area-inset-bottom,0px));
  padding-bottom:env(safe-area-inset-bottom,0px);
  overflow-x:auto;overflow-y:hidden;
  scrollbar-width:none;-ms-overflow-style:none;}
.ad-bottom-bar::-webkit-scrollbar{display:none;}
/* Mobile-only top bar with Home + Logout — was missing entirely
   (screenshot feedback, Aug 2026: "home page redirect icon and logout
   icon missing"). Both actions genuinely only existed inside
   .ad-sidebar, which is display:none on mobile — there was no
   alternative anywhere else, not even added to the 21-tab bottom bar.
   A small always-visible top strip (not buried among the scrollable
   tabs, where a user would have to scroll past all 21 to find it) is
   the most discoverable fix. */
.ad-mobile-topbar{display:none;}
@media(max-width:699px){
  .ad-mobile-topbar{display:flex;position:fixed;top:0;left:0;right:0;
    z-index:201;height:48px;background:var(--wc-navy);
    align-items:center;justify-content:space-between;padding:0 14px;
    border-bottom:1px solid rgba(255,255,255,.12);}
  .ad-content{padding-top:62px!important;}
}
.tab-btn-bar{position:relative;flex:0 0 auto;min-width:64px;display:flex;flex-direction:column;align-items:center;
  justify-content:center;gap:2px;border:none;background:transparent;text-decoration:none;
  cursor:pointer;font-family:'Inter',sans-serif;font-size:9px;font-weight:600;
  color:rgba(255,255,255,.5);transition:all .2s;padding:4px 6px;white-space:nowrap;}
.tab-btn-bar.active{color:var(--wc-green-lighter);}
.tab-btn-bar span.ti{font-size:16px;line-height:1;}
.tab-btn-bar span.tl{max-width:60px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
/* Cards */
.stat-card{background:#fff;border:1px solid var(--wc-border);border-radius:14px;padding:16px;
  transition:all .25s;box-shadow:0 2px 8px rgba(18,59,74,.05);}
.stat-card:hover{transform:translateY(-2px);box-shadow:0 8px 24px rgba(18,59,74,.10);}
.data-row{background:#fff;border:1px solid var(--wc-border);border-radius:11px;
  padding:12px 14px;margin-bottom:10px;transition:all .2s;}
.data-row:hover{box-shadow:0 4px 14px rgba(18,59,74,.08);}
.badge{display:inline-flex;align-items:center;font-size:11px;font-weight:700;
  padding:3px 10px;border-radius:50px;font-family:'Inter',sans-serif;white-space:nowrap;}
.ad-inp{width:100%;border:1.5px solid var(--wc-border);border-radius:9px;padding:9px 12px;
  font-family:'Inter',sans-serif;font-size:13px;color:#1e293b;
  background:var(--wc-warm-white);outline:none;transition:all .2s;}
.ad-inp:focus{border-color:var(--wc-green);background:#fff;box-shadow:0 0 0 3px rgba(91,158,50,.09);}
.ad-lbl{font-family:'Inter',sans-serif;font-size:12.5px;font-weight:700;
  color:#374151;margin:0 0 6px;display:block;}
.ad-btn{padding:10px 18px;border-radius:9px;border:none;cursor:pointer;
  font-family:'Inter',sans-serif;font-size:13.5px;font-weight:700;color:#fff;
  background:linear-gradient(135deg,var(--wc-green),var(--wc-green-dark));
  box-shadow:0 4px 14px rgba(91,158,50,.28);transition:all .2s;}
.ad-btn:hover{transform:translateY(-1px);box-shadow:0 6px 18px rgba(91,158,50,.36);}
.ad-btn:disabled{opacity:.6;cursor:not-allowed;transform:none;box-shadow:none;}
.btn-sm{padding:6px 12px;border-radius:7px;border:none;cursor:pointer;
  font-family:'Inter',sans-serif;font-size:12px;font-weight:600;transition:all .2s;}
.btn-green{background:var(--wc-green);color:#fff;}.btn-green:hover{background:var(--wc-green-dark);}
.btn-navy{background:var(--wc-navy);color:#fff;}.btn-navy:hover{background:var(--wc-navy-mid);}
.btn-red{background:#dc2626;color:#fff;}.btn-red:hover{background:#b91c1c;}
.btn-amber{background:#d97706;color:#fff;}.btn-amber:hover{background:#b45309;}
.btn-outline{background:transparent;border:1.5px solid var(--wc-border);color:var(--wc-muted);}
.btn-outline:hover{border-color:var(--wc-green);color:var(--wc-green);}
.modal-bg{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:2000;
  display:flex;align-items:flex-end;justify-content:center;padding:0;}
.modal-box{background:#fff;border-radius:20px 20px 0 0;width:100%;max-width:480px;
  max-height:90vh;overflow-y:auto;box-shadow:0 -8px 40px rgba(0,0,0,.25);}
@media(min-width:640px){
  .modal-bg{align-items:center;padding:16px;}
  .modal-box{border-radius:18px;}
}
.filter-bar{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px;}
.fchip{padding:7px 14px;border-radius:50px;border:1.5px solid var(--wc-border);
  background:#fff;font-family:'Inter',sans-serif;font-size:12px;
  font-weight:600;cursor:pointer;transition:all .2s;color:var(--wc-muted);white-space:nowrap;}
.fchip:hover{border-color:var(--wc-green);color:var(--wc-green);}
.fchip.on{background:var(--wc-green);border-color:var(--wc-green);color:#fff;}
/* Bar chart */
.bar-wrap{display:flex;align-items:flex-end;gap:6px;height:120px;padding:8px 0 0;}
.bar{flex:1;min-width:0;border-radius:4px 4px 0 0;transition:all .3s;
  background:linear-gradient(180deg,var(--wc-green),var(--wc-green-dark));cursor:default;position:relative;}
.bar:hover{opacity:.85;}
.bar-label{font-family:'Inter',sans-serif;font-size:9px;color:#6b7688;
  text-align:center;margin-top:4px;white-space:nowrap;overflow:hidden;
  text-overflow:ellipsis;}
`;

const NAV = [
  {id:"live",         icon:"🟢"},
  {id:"overview",     icon:"📊"},
  {id:"analytics",    icon:"📈"},
  {id:"announcements",icon:"📢"},
  {id:"appointments", icon:"📅"},
  {id:"second_opinions", icon:"🩺", label:"Second Opinions"},
  {id:"doctors",      icon:"👨‍⚕️"},
  {id:"physiotherapists", icon:"🏃"},
  {id:"physiotherapy_bookings", icon:"📋"},
  {id:"doctor_leave", icon:"🏖️"},
  {id:"empanelments", icon:"🏥"},
  {id:"hospitals",    icon:"🏨"},
  {id:"companies",    icon:"🏢"},
  {id:"reviews",      icon:"⭐"},
  {id:"manual_reviews",icon:"📸"},
  {id:"testimonials", icon:"💬"},
  {id:"contacts",     icon:"📬"},
  {id:"patients",     icon:"🧑‍💼"},
  {id:"flagged_accounts",icon:"🚩"},
  {id:"consent_records",icon:"📝"},
  {id:"payouts",      icon:"💸"},
  {id:"refunds",      icon:"↩️"},
  {id:"chat",         icon:"💬"},
  {id:"specialties",   icon:"🔬"},
  {id:"home_healthcare",icon:"🏠"},
  {id:"blog",icon:"📝"},
  {id:"pharmacy",icon:"💊"},
  {id:"family_plans",icon:"💚"},
  {id:"payment_verifications",icon:"💳"},
  {id:"upgrade_requests",icon:"⬆️"},
  {id:"security",icon:"🔐"},
];

export default function AdminDashboard() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const token = localStorage.getItem("wc4a_token");
  const [searchParams] = useSearchParams();
  // Older notifications and emails used these link names.
  const requestedTab = searchParams.get("tab") || searchParams.get("section") || "overview";
  const section = {
    lab_family: "family_plans", lab_bookings: "family_plans", lab_applications: "family_plans", pharmacy_applications: "pharmacy",
    pharmacy_subscription_verifications: "payment_verifications", lab_subscription_verifications: "payment_verifications",
  }[requestedTab] || requestedTab;
  const [stats,    setStats]    = useState(null);
  const [showNotify, setShowNotify] = useState(false);
  const [queueCounts, setQueueCounts] = useState({
    payment_verifications: 0, refunds: 0, contacts: 0, upgrade_requests: 0,
  });

  useEffect(()=>{
    document.title="Admin Dashboard — We Care 4 'all'";
    fetchStats();
    fetchQueueCounts();
    const id = setInterval(fetchQueueCounts, 30000);
    return () => clearInterval(id);
  },[]);

  const fetchStats=async()=>{
    try{
      const res=await adminFetch(`${API}/admin/stats`,
        {headers:{Authorization:`Bearer ${token}`}});
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json=await res.json();
      setStats(json);
    }catch{
      setTimeout(fetchStats, 1500);
    }
  };

  const fetchQueueCounts=async()=>{
    try{
      const res=await adminFetch(`${API}/admin/queue-counts`,
        {headers:{Authorization:`Bearer ${token}`}});
      const json=await res.json();
      if(res.ok) setQueueCounts({
        payment_verifications: json.payment_verifications || 0,
        refunds: json.refunds || 0,
        contacts: json.contacts || 0,
        upgrade_requests: json.upgrade_requests || 0,
      });
    }catch{}
  };

  const badgeFor = (id) => {
    const n = queueCounts[id] || 0;
    return n > 0 ? n : 0;
  };

  return(
    <div className="ad">
      <style>{G}</style>

      {/* Mobile-only top bar — Home + Logout, was missing entirely on
          mobile since both only existed inside .ad-sidebar (hidden at
          max-width:699px). See the .ad-mobile-topbar CSS comment above
          for the full explanation. */}
      <div className="ad-mobile-topbar">
        <a href="/" target="_blank" rel="noopener noreferrer" title="View public site"
          style={{width:"32px",height:"32px",borderRadius:"7px",display:"flex",
            alignItems:"center",justifyContent:"center",textDecoration:"none",
            background:"rgba(255,255,255,.08)",fontSize:"16px"}}>
          🏠
        </a>
        <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:4}}>
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",fontWeight:"700",
            color:"#fff",margin:0}}>{t("adminDashboard.panel")}</p>
          <RolePill role="admin" />
        </div>
        {/* Fixed (Aug 2026 — "logout icon is not visible"): this used
            to be the Unicode ⏻ (U+23FB "POWER SYMBOL") character —
            not every mobile device's font has a glyph for that
            specific codepoint, so on devices/browsers without one it
            silently renders as a blank box (exactly what the
            screenshot showed) instead of falling back to anything
            visible. An inline SVG renders identically on every device
            regardless of font coverage — no glyph lookup involved at
            all. */}
        <button onClick={()=>{logout();navigate("/");}}
          title={t("adminDashboard.logout")}
          style={{width:"32px",height:"32px",borderRadius:"7px",border:"none",cursor:"pointer",
            display:"flex",alignItems:"center",justifyContent:"center",
            background:"rgba(220,38,38,.18)",color:"#fca5a5"}}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2v10" />
            <path d="M18.36 6.64a9 9 0 1 1-12.73 0" />
          </svg>
        </button>
      </div>

      {/* Desktop Sidebar */}
      <div className="ad-sidebar">
        <div style={{padding:"18px 16px 12px",
          borderBottom:"1px solid rgba(255,255,255,.08)",
          display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
          <Link to="/" style={{textDecoration:"none"}}>
            <p style={{fontFamily:"'Manrope',sans-serif",fontSize:"16px",
              fontWeight:"700",color:"#fff",margin:0}}>
              We Care 4 <span style={{color:"var(--wc-green-lighter)"}}>'all'</span>
            </p>
            <div style={{marginTop:6}}><RolePill role="admin" /></div>
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",
              color:"rgba(255,255,255,.38)",margin:"3px 0 0"}}>{t("adminDashboard.panel")}</p>
          </Link>
          <div style={{display:"flex",alignItems:"center",gap:"6px"}}>
            <a href="/" target="_blank" rel="noopener noreferrer" title="View public site"
              style={{width:"30px",height:"30px",borderRadius:"7px",display:"flex",
                alignItems:"center",justifyContent:"center",textDecoration:"none",
                background:"rgba(255,255,255,.08)",fontSize:"14px"}}>
              🏠
            </a>
            <NotificationBell/>
          </div>
        </div>
        <nav style={{padding:"10px 0",flex:1}}>
          {NAV.map(({id,icon,label})=>(
            <Link key={id} to={`/admin/dashboard?tab=${id}`}
              className={`nav-item${section===id?" active":""}`}>
              <span style={{fontSize:"16px",flexShrink:0}}>{icon}</span>
              <span className="nav-label">{t(`adminDashboard.nav.${id}`, label)}</span>
              {badgeFor(id) > 0 && <span className="nav-badge">{badgeFor(id) > 99 ? "99+" : badgeFor(id)}</span>}
            </Link>
          ))}
        </nav>
        <div style={{padding:"12px 14px",
          borderTop:"1px solid rgba(255,255,255,.08)"}}>
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",
            color:"rgba(255,255,255,.45)",marginBottom:"8px",
            overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
            {user?.name||user?.email||t("adminDashboard.adminFallback")}
          </p>
          <Link to="/" target="_blank" rel="noopener noreferrer"
            style={{display:"block",width:"100%",padding:"8px",borderRadius:"8px",
              background:"rgba(255,255,255,.08)",border:"1px solid rgba(255,255,255,.14)",
              color:"#fff",fontFamily:"'Inter',sans-serif",fontSize:"12.5px",fontWeight:"600",
              textDecoration:"none",textAlign:"center",marginBottom:"8px",boxSizing:"border-box"}}>
            🏠 Home
          </Link>
          <button onClick={()=>{logout();navigate("/");}}
            style={{width:"100%",padding:"8px",borderRadius:"8px",
              background:"rgba(220,38,38,.15)",
              border:"1px solid rgba(220,38,38,.25)",
              color:"#fca5a5",fontFamily:"'Inter',sans-serif",
              fontSize:"12px",cursor:"pointer"}}>
            {t("adminDashboard.logout")}
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="ad-content">
        {section==="live"         && <LiveFeed token={token}/>}
        {section==="overview"     && <Overview stats={stats} token={token} onNotify={()=>setShowNotify(true)}/>}
        {section==="analytics"    && <Analytics token={token}/>}
        {section==="announcements"&& <Announcements token={token}/>}
        {section==="appointments" && <Appointments token={token}/>}
        {section==="second_opinions" && <SecondOpinions/>}
        {section==="doctors"      && <Doctors token={token}/>}
        {section==="physiotherapists" && <Physiotherapists token={token}/>}
        {section==="physiotherapy_bookings" && <PhysiotherapyBookings token={token}/>}
        {section==="doctor_leave" && <DoctorLeaveOverview token={token}/>}
        {section==="empanelments" && <Empanelments token={token}/>}
        {section==="hospitals"    && <Hospitals token={token}/>}
        {section==="companies"    && <Companies token={token}/>}
        {section==="reviews"      && <Reviews token={token}/>}
        {section==="manual_reviews" && <ManualReviews token={token}/>}
        {section==="testimonials" && <Testimonials token={token}/>}
        {section==="contacts"     && <Contacts token={token}/>}
        {section==="patients"     && <Patients token={token}/>}
        {section==="flagged_accounts" && <FlaggedAccounts token={token}/>}
        {section==="consent_records" && <ConsentRecords token={token}/>}
        {section==="payouts"      && <Payouts token={token}/>}
        {section==="refunds"      && <Refunds token={token}/>}
        {section==="chat"         && <AdminChatEmbed/>}
        {section==="specialties"   && <Specialties token={token}/>}
        {section==="home_healthcare" && <HomeHealthcareServices token={token}/>}
        {section==="blog" && <BlogPosts token={token}/>}
        {section==="pharmacy" && <MedicineDeliveryOrders token={token}/>}
        {section==="family_plans" && <FamilyPlans token={token}/>}
        {section==="payment_verifications" && <PaymentVerifications token={token}/>}
        {section==="upgrade_requests" && <UpgradeRequests token={token}/>}
        {section==="security" && <AdminSecurity token={token}/>}
      </div>

      {/* Mobile Bottom Tab Bar */}
      <div className="ad-bottom-bar">
        {NAV.map(({id,icon,label})=>(
          <Link key={id} to={`/admin/dashboard?tab=${id}`}
            className={`tab-btn-bar${section===id?" active":""}`}>
            <span className="ti">{icon}</span>
            {badgeFor(id) > 0 && <span className="tab-badge">{badgeFor(id) > 99 ? "99+" : badgeFor(id)}</span>}
            {/* Full label, ellipsis-truncated by CSS (max-width on .tl) instead
                of .slice(0,5) — slicing a Tamil string by character count can
                cut a combining vowel sign off from its base consonant,
                rendering a broken/invisible glyph rather than a clean word. */}
            <span className="tl">{t(`adminDashboard.nav.${id}`, label)}</span>
          </Link>
        ))}
      </div>

      {/* Notification Modal */}
      {showNotify&&(
        <NotificationModal
          token={token}
          onClose={()=>setShowNotify(false)}
        />
      )}
    </div>
  );
}
