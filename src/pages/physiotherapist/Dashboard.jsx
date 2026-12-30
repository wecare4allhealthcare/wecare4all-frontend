import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../context/AuthContext";
import PhysioTherapyAreas from "../../components/PhysioTherapyAreas";
import RolePill from "../../components/RolePill";
import PayoutHistory from "../../components/PayoutHistory";
import {
  canJoinVideo, checksFromMode, formatSlot, joinTherapyAreas, modeFromChecks,
  parseTherapyAreas, paymentLabel, physioRequest, rupees, sessionFeeLabel, sessionLabel,
} from "../../utils/physiotherapy";

const CSS = `
.phd{min-height:100vh;background:var(--wc-page-bg);font-family:'Inter',sans-serif;}
.phd *{box-sizing:border-box;}
.phd-wrap{max-width:860px;margin:0 auto;padding:24px 16px 60px;}
.phd-card{background:#fff;border:1px solid var(--wc-border);border-radius:14px;padding:18px;margin-bottom:14px;}
.phd-tabs{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 16px;}
.phd-tab{padding:8px 14px;border-radius:8px;border:1.5px solid var(--wc-border);background:#fff;font-family:inherit;font-weight:700;font-size:13px;color:var(--wc-navy);cursor:pointer;}
.phd-tab.on{background:var(--wc-navy);border-color:var(--wc-navy);color:#fff;}
.phd-grid{display:grid;grid-template-columns:1fr;gap:12px;}
@media(min-width:700px){.phd-grid{grid-template-columns:1fr 1fr;}.phd-full{grid-column:span 2;}}
.phd-lbl{display:block;font-size:12px;font-weight:700;color:#374151;margin-bottom:5px;}
.phd-inp{width:100%;border:1.5px solid var(--wc-border);border-radius:9px;padding:11px 13px;font-family:inherit;font-size:14px;background:#fff;color:#1e293b;}
.phd-inp:disabled{background:#f1f5f9;color:#6b7688;cursor:not-allowed;}
.phd-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;}
.phd-btn{padding:8px 14px;border-radius:8px;border:none;font-family:inherit;font-weight:700;font-size:13px;cursor:pointer;}
.phd-btn:disabled{opacity:.6;cursor:not-allowed;}
.phd-note{margin:4px 0 0;font-size:11.5px;color:var(--wc-muted);}
`;

const emptyProfile = {
  full_name: "", qualification: "", specialization: "", experience_years: "",
  city: "", area: "", bio: "", registration_number: "", mode: "all",
  phone: "", commission_rate: "", consultation_fee: "", consultation_fee_to: "", home_visit_fee: "", home_visit_fee_to: "",
};

export default function PhysiotherapistDashboard() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState("sessions");
  const [sessions, setSessions] = useState(null);
  const [payouts, setPayouts] = useState([]);
  const [payoutsLoading, setPayoutsLoading] = useState(false);
  const [payoutsError, setPayoutsError] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [joiningId, setJoiningId] = useState(null);
  const [profile, setProfile] = useState(emptyProfile);
  const [profileLoading, setProfileLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveErr, setSaveErr] = useState("");
  const [saved, setSaved] = useState(false);
  const [pwd, setPwd] = useState({ current: "", next: "", confirm: "" });
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdErr, setPwdErr] = useState("");
  const [pwdSaved, setPwdSaved] = useState(false);
  const modes = checksFromMode(profile.mode);

  const loadSessions = useCallback(async () => {
    try {
      const json = await physioRequest("/my-sessions");
      setSessions(json.sessions || []);
      setError("");
    } catch (err) {
      setError(err.message);
      setSessions(null);
    }
  }, []);

  const loadPayouts = useCallback(async () => {
    setPayoutsLoading(true);
    try {
      const json = await physioRequest("/my-payouts");
      setPayouts(json.payouts || []);
      setPayoutsError("");
    } catch (err) {
      setPayoutsError(err.message);
      setPayouts([]);
    } finally {
      setPayoutsLoading(false);
    }
  }, []);

  const loadProfile = useCallback(async () => {
    setProfileLoading(true);
    try {
      const json = await physioRequest("/my-profile");
      setProfile({
        ...emptyProfile,
        ...json,
        specialization: joinTherapyAreas(json.therapy_areas || json.specialization),
        experience_years: json.experience_years ?? "",
      });
    } catch (err) {
      setSaveErr(err.message);
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = "Physiotherapist Dashboard — We Care 4 'all'";
    loadSessions();
    loadProfile();
    loadPayouts();
  }, [loadSessions, loadProfile, loadPayouts]);

  const setField = (k, v) => setProfile((p) => ({ ...p, [k]: v }));

  const updateStatus = async (booking, status) => {
    if (busyId) return;
    setBusyId(booking.id);
    try {
      await physioRequest(`/my-sessions/${booking.id}/status`, { method: "PUT", body: { status } });
      await loadSessions();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const joinVideo = (booking) => {
    if (joiningId) return;
    setJoiningId(booking.id);
    navigate(`/physiotherapy/video/${booking.id}`);
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaveErr("");
    setSaved(false);
    const mode = modeFromChecks(modes.clinic, modes.home_visit);
    if (!profile.full_name.trim()) return setSaveErr("Full name is required.");
    if (!mode) return setSaveErr("Select Clinic, Home Visit, or both.");
    if (!parseTherapyAreas(profile.specialization).length) return setSaveErr("Select at least one therapy area.");
    setSaving(true);
    try {
      const json = await physioRequest("/my-profile", {
        method: "PUT",
        body: {
          full_name: profile.full_name.trim(),
          qualification: profile.qualification,
          therapy_areas: parseTherapyAreas(profile.specialization),
          experience_years: profile.experience_years === "" ? 0 : Number(profile.experience_years),
          city: profile.city,
          area: profile.area,
          bio: profile.bio,
          registration_number: profile.registration_number,
          mode,
        },
      });
      const next = json.physiotherapist || {};
      setProfile((p) => ({ ...p, ...next, specialization: joinTherapyAreas(next.therapy_areas || next.specialization) }));
      setSaved(true);
    } catch (err) {
      setSaveErr(err.message);
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (pwdSaving) return;
    setPwdErr("");
    setPwdSaved(false);
    if (!pwd.current) return setPwdErr("Current password required");
    if (!pwd.next) return setPwdErr("New password required");
    if (pwd.next.length < 8) return setPwdErr("New password must be at least 8 characters");
    if (pwd.next !== pwd.confirm) return setPwdErr("Passwords don't match");
    setPwdSaving(true);
    try {
      await physioRequest("/change-password", {
        method: "POST",
        body: { current_password: pwd.current, new_password: pwd.next },
      });
      setPwd({ current: "", next: "", confirm: "" });
      setPwdSaved(true);
    } catch (err) {
      setPwdErr(err.message);
    } finally {
      setPwdSaving(false);
    }
  };

  return (
    <div className="phd">
      <style>{CSS}</style>
      <div className="wc-portal-header">
        <div style={{ maxWidth: 860, margin: "0 auto", display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <div>
            <Link to="/" style={{ textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
              <img src="/assets/img/logo/final.webp" alt="" width="28" height="28" />
              <span style={{ fontFamily: "'Manrope',sans-serif", fontWeight: 700, color: "#fff", fontSize: 14 }}>We Care 4 'all'</span>
            </Link>
            <div style={{ marginBottom: 6 }}><RolePill role="physiotherapist" /></div>
            <h1 style={{ margin: 0, color: "#fff", fontSize: 24, fontFamily: "'Manrope',sans-serif" }}>{profile.full_name || user?.name || "Dashboard"}</h1>
          </div>
          <button type="button" onClick={logout} style={{ padding: "8px 14px", borderRadius: 8, border: "1px solid rgba(255,255,255,.3)", background: "transparent", color: "#fff", fontWeight: 700, cursor: "pointer" }}>
            Log out
          </button>
        </div>
      </div>
      <div className="phd-wrap">
        <div className="phd-tabs">
          <button type="button" className={`phd-tab${tab === "sessions" ? " on" : ""}`} onClick={() => setTab("sessions")}>My Patient Sessions</button>
          <button type="button" className={`phd-tab${tab === "payouts" ? " on" : ""}`} onClick={() => setTab("payouts")}>Payment & Payout History</button>
          <button type="button" className={`phd-tab${tab === "profile" ? " on" : ""}`} onClick={() => setTab("profile")}>My Profile</button>
        </div>

        {tab === "sessions" && (
          <>
            {error && <p role="alert" style={{ color: "#dc2626" }}>{error}</p>}
            {sessions === null && !error && <p>Loading…</p>}
            {sessions?.length === 0 && !error && <p style={{ color: "var(--wc-muted)" }}>No sessions assigned yet.</p>}
            {sessions?.map((b) => (
              <div key={b.id} className="phd-card">
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                  <strong style={{ color: "var(--wc-navy)" }}>{b.patient?.full_name || "Patient"}</strong>
                  <span style={{ fontSize: 12, fontWeight: 700, textTransform: "capitalize", color: "var(--wc-teal)" }}>{b.status}</span>
                </div>
                <p style={{ margin: "6px 0", fontSize: 13, color: "var(--wc-muted)" }}>
                  {sessionLabel(b.session_type)} · {formatSlot(b)} · {rupees(b.payment_amount)} · {paymentLabel(b, t)}
                </p>
                {b.patient?.mobile && <p style={{ margin: "0 0 8px", fontSize: 13 }}>📞 {b.patient.mobile}</p>}
                {b.patient_address && <p style={{ margin: "0 0 8px", fontSize: 13, color: "var(--wc-muted)" }}>📍 {b.patient_address}</p>}
                {b.notes && <p style={{ margin: "0 0 8px", fontSize: 13, color: "#334155" }}>{b.notes}</p>}
                <div className="phd-actions">
                  {b.status === "pending" && (
                    <button type="button" className="phd-btn" disabled={busyId === b.id}
                      onClick={() => updateStatus(b, "approved")}
                      style={{ background: "var(--wc-green)", color: "#fff" }}>
                      {busyId === b.id ? "Confirming…" : "Confirm"}
                    </button>
                  )}
                  {b.status === "approved" && (
                    <button type="button" className="phd-btn" disabled={busyId === b.id}
                      onClick={() => updateStatus(b, "completed")}
                      style={{ background: "var(--wc-navy)", color: "#fff" }}>
                      {busyId === b.id ? "Completing…" : "Complete"}
                    </button>
                  )}
                  {canJoinVideo(b) && (
                    <button type="button" className="phd-btn" disabled={joiningId === b.id}
                      onClick={() => joinVideo(b)}
                      style={{ background: "var(--wc-green)", color: "#fff" }}>
                      {joiningId === b.id ? "Joining…" : "🎥 Join Video"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </>
        )}

        {tab === "payouts" && (
          <PayoutHistory items={payouts} loading={payoutsLoading} error={payoutsError} />
        )}

        {tab === "profile" && (
          <>
            {profileLoading ? <p>Loading profile…</p> : (
              <form className="phd-card" onSubmit={saveProfile}>
                <h2 style={{ fontSize: 19, color: "var(--wc-navy)", margin: "0 0 14px" }}>My Profile</h2>
                <div className="phd-grid">
                  <div className="phd-full">
                    <label className="phd-lbl" htmlFor="pt-name">Full Name</label>
                    <input id="pt-name" className="phd-inp" value={profile.full_name} onChange={(e) => setField("full_name", e.target.value)} required />
                  </div>
                  <div>
                    <label className="phd-lbl" htmlFor="pt-qual">Qualification</label>
                    <input id="pt-qual" className="phd-inp" value={profile.qualification || ""} placeholder="BPT, MPT" onChange={(e) => setField("qualification", e.target.value)} />
                  </div>
                  <div>
                    <label className="phd-lbl" htmlFor="pt-exp">Experience (years)</label>
                    <input id="pt-exp" className="phd-inp" type="number" min="0" value={profile.experience_years} onChange={(e) => setField("experience_years", e.target.value)} />
                  </div>
                  <div className="phd-full">
                    <span className="phd-lbl">Therapy Areas / Specializations</span>
                    <PhysioTherapyAreas value={profile.specialization} onChange={(v) => setField("specialization", v)} disabled={saving} />
                  </div>
                  <div>
                    <label className="phd-lbl" htmlFor="pt-city">City</label>
                    <input id="pt-city" className="phd-inp" value={profile.city || ""} onChange={(e) => setField("city", e.target.value)} />
                  </div>
                  <div>
                    <label className="phd-lbl" htmlFor="pt-area">Area</label>
                    <input id="pt-area" className="phd-inp" value={profile.area || ""} onChange={(e) => setField("area", e.target.value)} />
                  </div>
                  <div>
                    <label className="phd-lbl" htmlFor="pt-reg">Registration Number</label>
                    <input id="pt-reg" className="phd-inp" value={profile.registration_number || ""} onChange={(e) => setField("registration_number", e.target.value)} />
                  </div>
                  <div>
                    <span className="phd-lbl">Available Modes</span>
                    <div style={{ display: "flex", gap: 14, flexWrap: "wrap", paddingTop: 8 }}>
                      {[["clinic", "Clinic"], ["home_visit", "Home Visit"]].map(([key, label]) => (
                        <label key={key} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
                          <input type="checkbox" checked={!!modes[key]} disabled={saving}
                            onChange={(e) => setField("mode", modeFromChecks(
                              key === "clinic" ? e.target.checked : modes.clinic,
                              key === "home_visit" ? e.target.checked : modes.home_visit,
                            ))} />
                          {label}
                        </label>
                      ))}
                    </div>
                    <p className="phd-note">Clinic and Home Visit only.</p>
                  </div>
                  <div className="phd-full">
                    <label className="phd-lbl" htmlFor="pt-bio">Bio</label>
                    <textarea id="pt-bio" className="phd-inp" rows={4} value={profile.bio || ""} onChange={(e) => setField("bio", e.target.value)} />
                  </div>
                  <div>
                    <label className="phd-lbl" htmlFor="pt-phone">Phone</label>
                    <input id="pt-phone" className="phd-inp" value={profile.phone || ""} disabled readOnly />
                    <p className="phd-note">Managed by Admin</p>
                  </div>
                  <div>
                    <label className="phd-lbl" htmlFor="pt-comm">Commission Rate (%)</label>
                    <input id="pt-comm" className="phd-inp" value={profile.commission_rate ?? ""} disabled readOnly />
                    <p className="phd-note">Managed by Admin</p>
                  </div>
                  <div>
                    <label className="phd-lbl" htmlFor="pt-fee">Clinic Fee From (₹)</label>
                    <input id="pt-fee" className="phd-inp" value={profile.consultation_fee ?? ""} disabled readOnly />
                    <p className="phd-note">Managed by Admin · shown as {sessionFeeLabel(profile, "clinic")}</p>
                  </div>
                  <div>
                    <label className="phd-lbl" htmlFor="pt-fee-to">Clinic Fee To (₹)</label>
                    <input id="pt-fee-to" className="phd-inp" value={profile.consultation_fee_to ?? ""} disabled readOnly />
                    <p className="phd-note">Managed by Admin</p>
                  </div>
                  <div>
                    <label className="phd-lbl" htmlFor="pt-hv">Home Visit Fee From (₹)</label>
                    <input id="pt-hv" className="phd-inp" value={profile.home_visit_fee ?? ""} disabled readOnly />
                    <p className="phd-note">Managed by Admin · shown as {sessionFeeLabel(profile, "home_visit")}</p>
                  </div>
                  <div>
                    <label className="phd-lbl" htmlFor="pt-hv-to">Home Visit Fee To (₹)</label>
                    <input id="pt-hv-to" className="phd-inp" value={profile.home_visit_fee_to ?? ""} disabled readOnly />
                    <p className="phd-note">Managed by Admin</p>
                  </div>
                </div>
                {saveErr && <p role="alert" style={{ color: "#dc2626", fontSize: 13 }}>{saveErr}</p>}
                {saved && <p style={{ color: "#15803d", fontSize: 13 }}>Profile saved.</p>}
                <div className="phd-actions">
                  <button type="submit" className="phd-btn" disabled={saving} style={{ background: "var(--wc-navy)", color: "#fff" }}>
                    {saving ? "Saving…" : "Save Profile"}
                  </button>
                </div>
              </form>
            )}

            <form className="phd-card" onSubmit={changePassword}>
              <h2 style={{ fontSize: 19, color: "var(--wc-navy)", margin: "0 0 14px" }}>Change Password</h2>
              <div className="phd-grid">
                <div>
                  <label className="phd-lbl" htmlFor="pt-cur">Current Password</label>
                  <input id="pt-cur" className="phd-inp" type="password" autoComplete="current-password" value={pwd.current} onChange={(e) => setPwd((p) => ({ ...p, current: e.target.value }))} />
                </div>
                <div>
                  <label className="phd-lbl" htmlFor="pt-new">New Password</label>
                  <input id="pt-new" className="phd-inp" type="password" autoComplete="new-password" value={pwd.next} onChange={(e) => setPwd((p) => ({ ...p, next: e.target.value }))} />
                </div>
                <div className="phd-full">
                  <label className="phd-lbl" htmlFor="pt-cfm">Confirm New Password</label>
                  <input id="pt-cfm" className="phd-inp" type="password" autoComplete="new-password" value={pwd.confirm} onChange={(e) => setPwd((p) => ({ ...p, confirm: e.target.value }))} />
                </div>
              </div>
              {pwdErr && <p role="alert" style={{ color: "#dc2626", fontSize: 13 }}>{pwdErr}</p>}
              {pwdSaved && <p style={{ color: "#15803d", fontSize: 13 }}>Password changed.</p>}
              <div className="phd-actions">
                <button type="submit" className="phd-btn" disabled={pwdSaving} style={{ background: "var(--wc-navy)", color: "#fff" }}>
                  {pwdSaving ? "Updating…" : "Change Password"}
                </button>
              </div>
            </form>
            <p style={{ fontSize: 12, color: "var(--wc-muted)" }}>
              Need help? <Link to="/contact" style={{ color: "var(--wc-teal)", fontWeight: 700 }}>Contact support</Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
