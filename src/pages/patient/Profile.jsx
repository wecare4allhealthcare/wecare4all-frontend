/**
 * patient/Profile.jsx — Fix 3
 * FIXES:
 * 1. Mobile responsive — single column on small screens
 * 2. Shows all registration details: name, email, mobile, designation
 * 3. Pre-fills form from /auth/me response
 * 4. Save updates backend via /patients/profile
 */
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useTranslation } from "react-i18next";
import DeleteAccountSection from "./DeleteAccountSection";

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

const G = `
.pp{font-family:'Inter',sans-serif;color:#1e293b;background:#f0f6fc;min-height:100vh;}
.pp *{box-sizing:border-box;} .pp a{text-decoration:none;}
.pp h1,.pp h2,.pp h3{font-family:'Manrope',sans-serif;}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
.pp-inp{
  width:100%;border:1.5px solid var(--wc-border);border-radius:9px;
  padding:11px 13px;font-family:'Inter',sans-serif;font-size:14px;
  color:#1e293b;background:var(--wc-warm-white);outline:none;transition:all .2s;
  -webkit-appearance:none;
}
.pp-inp:focus{border-color:var(--wc-green);background:#fff;box-shadow:0 0 0 3px rgba(91,158,50,.09);}
.pp-inp:disabled{background:#f1f5f9;color:#6b7688;cursor:not-allowed;}
.pp-lbl{display:block;font-size:12px;font-weight:600;color:#374151;margin-bottom:5px;}
.pp-card{background:#fff;border:1px solid var(--wc-border);border-radius:14px;
  padding:20px;margin-bottom:14px;animation:fadeUp .4s ease forwards;}
.pp-sec{font-family:'Inter',sans-serif;font-size:11px;font-weight:700;
  color:var(--wc-green);letter-spacing:1.5px;text-transform:uppercase;
  padding-bottom:8px;border-bottom:1.5px solid var(--wc-border);margin-bottom:16px;}
.save-btn{background:linear-gradient(135deg,var(--wc-green),var(--wc-green-dark));color:#fff;
  font-family:'Inter',sans-serif;font-weight:700;font-size:14px;
  padding:13px 28px;border-radius:9px;border:none;cursor:pointer;
  box-shadow:0 4px 16px rgba(91,158,50,.35);transition:all .25s;
  width:100%;}
.save-btn:hover{transform:translateY(-1px);}
.save-btn:disabled{opacity:.6;cursor:not-allowed;transform:none;}
/* 2-col grid on tablet+, 1-col on mobile */
.pp-grid{display:grid;grid-template-columns:1fr;gap:12px;}
@media(min-width:560px){
  .pp-grid{grid-template-columns:1fr 1fr;}
  .pp-full{grid-column:span 2;}
  .save-btn{width:auto;}
}
`;

const BLOOD_GROUPS = ["A+","A-","B+","B-","AB+","AB-","O+","O-"];
const STATES = [
  "Tamil Nadu","Kerala","Karnataka","Andhra Pradesh","Telangana",
  "Maharashtra","Delhi","Gujarat","Rajasthan","Punjab",
  "West Bengal","Odisha","Bihar","Uttar Pradesh","Madhya Pradesh","Others"
];

export default function PatientProfile() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [form, setForm] = useState({
    full_name:"", email:"", mobile:"", designation:"Patient",
    date_of_birth:"", gender:"", blood_group:"",
    address:"", city:"", state:"", pincode:"", emergency_contact:"",
  });
  const [patientId, setPatientId] = useState("");
  // Assume a password exists until the server says otherwise.
  const [pwStatus, setPwStatus] = useState({ hasPassword: true, temporary: false });
  // Copy-feedback for the Patient ID button below — clicking Copy had no
  // visible confirmation at all (client feedback: "when copy click make
  // come changes like its copied"), so a person had no way to tell if
  // the click actually worked. Flips the button to a green "Copied!"
  // state for 2s, then reverts.
  const [idCopied, setIdCopied] = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [fetching, setFetching] = useState(true);
  const [saved,    setSaved]    = useState(false);
  const [err,      setErr]      = useState("");

  useEffect(() => {
    document.title = "My Profile — We Care 4 'all'";
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    setFetching(true);
    try {
      const token = localStorage.getItem("wc4a_token");
      const res   = await fetch(`${API}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (res.ok) {
        setPatientId(json.patient_id || "");
        setPwStatus({ hasPassword: json.has_password !== false, temporary: !!json.must_change_password });
        setForm(p => ({
          ...p,
          full_name:         json.name          || json.full_name    || "",
          email:             json.email         || "",
          mobile:            json.mobile        || "",
          designation:       json.designation   || "Patient",
          date_of_birth:     json.date_of_birth || "",
          gender:            json.gender        || "",
          blood_group:       json.blood_group   || "",
          address:           json.address       || "",
          city:              json.city          || "",
          state:             json.state         || "",
          pincode:           json.pincode       || "",
          emergency_contact: json.emergency_contact || "",
        }));
      }
    } catch (e) {
      console.error("Profile fetch error:", e);
    } finally {
      setFetching(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault(); setErr(""); setSaved(false);
    if (!form.full_name.trim()) { setErr(t("profilePage.nameRequired")); return; }
    setLoading(true);
    try {
      const token = localStorage.getItem("wc4a_token");
      const res   = await fetch(`${API}/patients/profile`, {
        method:  "PUT",
        headers: { "Content-Type":"application/json",
          Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          full_name:         form.full_name,
          date_of_birth:     form.date_of_birth || null,
          gender:            form.gender        || null,
          blood_group:       form.blood_group   || null,
          address:           form.address       || null,
          city:              form.city          || null,
          state:             form.state         || null,
          pincode:           form.pincode       || null,
          emergency_contact: form.emergency_contact || null,
        }),
      });
      if (!res.ok) {
        const j = await res.json();
        throw new Error(j.detail || t("profilePage.updateFailed"));
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setLoading(false);
    }
  };

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  // Loading spinner
  if (fetching) return (
    <div className="pp" style={{display:"flex",alignItems:"center",
      justifyContent:"center",minHeight:"100vh"}}>
      <style>{G}</style>
      <div style={{textAlign:"center"}}>
        <div style={{width:"36px",height:"36px",border:"3px solid var(--wc-border)",
          borderTop:"3px solid var(--wc-green)",borderRadius:"50%",
          animation:"spin .8s linear infinite",margin:"0 auto 12px"}}/>
        <p style={{fontFamily:"'Inter',sans-serif",color:"#6b7688",fontSize:"14px"}}>
          {t("profilePage.loading")}
        </p>
      </div>
    </div>
  );

  const initials = (form.full_name || user?.name || "P")[0].toUpperCase();

  return (
    <div className="pp">
      <style>{G}</style>

      {/* ── Header bar ── */}
      <div style={{background:"linear-gradient(135deg,var(--wc-navy),var(--wc-navy-mid))",
        padding:"20px 20px 24px"}}>
        <div style={{maxWidth:"720px",margin:"0 auto",
          display:"flex",justifyContent:"space-between",
          alignItems:"center",flexWrap:"wrap",gap:"12px"}}>
          <div>
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",
              color:"rgba(255,255,255,.5)",marginBottom:"4px",
              textTransform:"uppercase",letterSpacing:"1px"}}>
              {t("profilePage.patientProfile")}
            </p>
            <h1 style={{fontSize:"clamp(18px,3vw,26px)",fontWeight:"700",
              color:"#fff",margin:0}}>
              {form.full_name || user?.name || t("profilePage.myProfileFallback")}
            </h1>
          </div>
          <Link to="/patient/dashboard" style={{
            padding:"9px 18px",borderRadius:"8px",
            background:"rgba(255,255,255,.12)",
            border:"1px solid rgba(255,255,255,.20)",
            color:"#fff",fontFamily:"'Inter',sans-serif",
            fontWeight:"500",fontSize:"13px",
          }}>
            {t("profilePage.backToDashboard")}
          </Link>
        </div>
      </div>

      {/* ── Content ── */}
      <div style={{maxWidth:"720px",margin:"0 auto",padding:"20px 16px 40px"}}>

        {/* Avatar card */}
        <div className="pp-card" style={{display:"flex",alignItems:"center",gap:"16px"}}>
          <div style={{
            width:"64px",height:"64px",flexShrink:0,
            background:"linear-gradient(135deg,var(--wc-navy),var(--wc-green))",
            borderRadius:"50%",display:"flex",alignItems:"center",
            justifyContent:"center",
          }}>
            <span style={{fontFamily:"'Manrope',sans-serif",
              fontSize:"28px",fontWeight:"700",color:"#fff"}}>
              {initials}
            </span>
          </div>
          <div style={{minWidth:0}}>
            <h2 style={{fontSize:"18px",fontWeight:"700",color:"var(--wc-navy)",
              margin:"0 0 4px",overflow:"hidden",textOverflow:"ellipsis",
              whiteSpace:"nowrap"}}>
              {form.full_name || t("profilePage.addYourName")}
            </h2>
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",
              color:"#6b7688",margin:0,overflow:"hidden",
              textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
              {form.email || form.mobile || ""}
              {form.designation && form.designation !== "Patient" &&
                <span style={{marginLeft:"8px",padding:"2px 8px",
                  background:"var(--wc-sage)",color:"var(--wc-green)",borderRadius:"50px",
                  fontSize:"11px",fontWeight:"600"}}>
                  {t(`profilePage.designationLabels.${form.designation}`, form.designation)}
                </span>}
            </p>
          </div>
        </div>

        <form onSubmit={handleSave}>

          {/* ── Account Info (read-only) ── */}
          <div className="pp-card">
            <p className="pp-sec">{t("profilePage.accountInfo")}</p>
            {patientId && (
              <div style={{background:"var(--wc-sage)",border:"1px solid #86efac",borderRadius:"10px",
                padding:"12px 14px",marginBottom:"14px",display:"flex",
                justifyContent:"space-between",alignItems:"center",gap:"10px",flexWrap:"wrap"}}>
                <div>
                  <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",fontWeight:700,
                    color:"#166534",margin:0,textTransform:"uppercase",letterSpacing:"0.5px"}}>
                    Your Patient ID — use this to log in
                  </p>
                  <p style={{fontFamily:"'Inter',sans-serif",fontSize:"18px",fontWeight:800,
                    color:"var(--wc-navy)",margin:"2px 0 0",letterSpacing:"0.5px"}}>
                    {patientId}
                  </p>
                </div>
                <button type="button" onClick={()=>{
                    navigator.clipboard.writeText(patientId);
                    setIdCopied(true);
                    setTimeout(()=>setIdCopied(false), 2000);
                  }}
                  style={{background: idCopied ? "#16a34a" : "var(--wc-green)", color:"#fff", border:"none", borderRadius:"7px",
                    padding:"7px 14px",fontFamily:"'Inter',sans-serif",fontWeight:700,
                    fontSize:"12px",cursor:"pointer",flexShrink:0,display:"inline-flex",
                    alignItems:"center",gap:"5px",transition:"background .2s"}}>
                  {idCopied ? <>✓ Copied!</> : "Copy"}
                </button>
              </div>
            )}
            <div className="pp-grid">
              <div>
                <label className="pp-lbl" htmlFor="patient-profile-email-address">{t("profilePage.emailAddress")}</label>
                <input id="patient-profile-email-address" value={form.email} disabled className="pp-inp"
                  placeholder={t("profilePage.notSet")}/>
              </div>
              <div>
                <label className="pp-lbl" htmlFor="patient-profile-mobile-number">{t("profilePage.mobileNumber")}</label>
                <input id="patient-profile-mobile-number" value={form.mobile ? `+91 ${form.mobile}` : ""} disabled
                  className="pp-inp" placeholder={t("profilePage.notSet")}/>
              </div>
              <div className="pp-full">
                <label className="pp-lbl" htmlFor="patient-profile-designation">{t("profilePage.designation")}</label>
                <input id="patient-profile-designation" value={t(`profilePage.designationLabels.${form.designation}`, form.designation)} disabled className="pp-inp"/>
              </div>
            </div>
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",
              color:"#6b7688",marginTop:"10px",marginBottom:0}}>
              {t("profilePage.accountInfoNote")}
            </p>
          </div>

          {/* ── Change Password ── */}
          <ChangePasswordCard status={pwStatus} onChanged={() => setPwStatus({ hasPassword: true, temporary: false })}/>

          {/* ── Personal Info ── */}
          <div className="pp-card">
            <p className="pp-sec">{t("profilePage.personalInfo")}</p>
            <div className="pp-grid">
              <div className="pp-full">
                <label className="pp-lbl" htmlFor="patient-profile-full-name">{t("profilePage.fullName")}</label>
                <input id="patient-profile-full-name" value={form.full_name}
                  onChange={e => set("full_name", e.target.value)}
                  className="pp-inp" placeholder={t("profilePage.fullNamePlaceholder")}/>
              </div>
              <div>
                <label className="pp-lbl" htmlFor="patient-profile-date-of-birth">{t("profilePage.dob")}</label>
                <input id="patient-profile-date-of-birth" type="date" value={form.date_of_birth}
                  onChange={e => set("date_of_birth", e.target.value)}
                  className="pp-inp"/>
              </div>
              <div>
                <label className="pp-lbl" htmlFor="patient-profile-gender">{t("profilePage.gender")}</label>
                <select id="patient-profile-gender" value={form.gender}
                  onChange={e => set("gender", e.target.value)}
                  className="pp-inp">
                  <option value="">{t("profilePage.genderSelect")}</option>
                  <option value="male">{t("profilePage.genderMale")}</option>
                  <option value="female">{t("profilePage.genderFemale")}</option>
                  <option value="other">{t("profilePage.genderOther")}</option>
                </select>
              </div>
              <div>
                <label className="pp-lbl" htmlFor="patient-profile-blood-group">{t("profilePage.bloodGroup")}</label>
                <select id="patient-profile-blood-group" value={form.blood_group}
                  onChange={e => set("blood_group", e.target.value)}
                  className="pp-inp">
                  <option value="">{t("profilePage.bloodGroupSelect")}</option>
                  {BLOOD_GROUPS.map(b =>
                    <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
              <div>
                <label className="pp-lbl" htmlFor="patient-profile-emergency-contact">{t("profilePage.emergencyContact")}</label>
                <input id="patient-profile-emergency-contact" type="tel" value={form.emergency_contact}
                  onChange={e => set("emergency_contact", e.target.value)}
                  className="pp-inp" placeholder={t("profilePage.emergencyContactPlaceholder")}/>
              </div>
            </div>
          </div>

          {/* ── Address ── */}
          <div className="pp-card">
            <p className="pp-sec">{t("profilePage.address")}</p>
            <div className="pp-grid">
              <div className="pp-full">
                <label className="pp-lbl" htmlFor="patient-profile-street-address">{t("profilePage.streetAddress")}</label>
                <textarea id="patient-profile-street-address" value={form.address}
                  onChange={e => set("address", e.target.value)}
                  className="pp-inp" rows={2}
                  style={{resize:"vertical"}}
                  placeholder={t("profilePage.streetAddressPlaceholder")}/>
              </div>
              <div>
                <label className="pp-lbl" htmlFor="patient-profile-city">{t("profilePage.city")}</label>
                <input id="patient-profile-city" value={form.city}
                  onChange={e => set("city", e.target.value)}
                  className="pp-inp" placeholder={t("profilePage.cityPlaceholder")}/>
              </div>
              <div>
                <label className="pp-lbl" htmlFor="patient-profile-state">{t("profilePage.state")}</label>
                {/* Free-text with a datalist of common Indian states as
                    suggestions, instead of a locked dropdown — the old
                    dropdown's "Others" option had nowhere for the actual
                    value to go, so a patient outside India (or in an
                    Indian state not in the original short list) had
                    their real state silently discarded on save. A
                    datalist keeps the fast one-click pick for the common
                    Indian cases while letting anyone type their actual
                    state/province/region freely. */}
                <input id="patient-profile-state" list="patient-profile-state-list"
                  value={form.state} onChange={e => set("state", e.target.value)}
                  className="pp-inp" placeholder={t("profilePage.selectState")}/>
                <datalist id="patient-profile-state-list">
                  {STATES.filter(s => s !== "Others").map(s => <option key={s} value={s}/>)}
                </datalist>
              </div>
              <div>
                <label className="pp-lbl" htmlFor="patient-profile-pincode">{t("profilePage.pincode")}</label>
                {/* Was capped at maxLength=6 (India-only PIN code format),
                    which made it impossible to type a US ZIP+4, UK
                    postcode, Canadian postal code, etc. Widened to a
                    generic postal-code length ceiling that comfortably
                    fits every format we're likely to see. */}
                <input id="patient-profile-pincode" value={form.pincode}
                  onChange={e => set("pincode", e.target.value)}
                  className="pp-inp" placeholder={t("profilePage.pincodePlaceholder")} maxLength={12}/>
              </div>
            </div>
          </div>

          {/* Error / Success */}
          {err && (
            <div style={{background:"#fef2f2",border:"1px solid #fecaca",
              borderRadius:"10px",padding:"12px 16px",marginBottom:"14px"}}>
              <p style={{fontFamily:"'Inter',sans-serif",color:"#dc2626",
                fontSize:"13px",margin:0}}>⚠ {err}</p>
            </div>
          )}
          {saved && (
            <div style={{background:"var(--wc-sage)",border:"1px solid #86efac",
              borderRadius:"10px",padding:"12px 16px",marginBottom:"14px"}}>
              <p style={{fontFamily:"'Inter',sans-serif",color:"#15803d",
                fontSize:"13px",margin:0}}>{t("profilePage.updateSuccess")}</p>
            </div>
          )}

          {/* Save button */}
          <button type="submit" disabled={loading} className="save-btn">
            {loading ? t("profilePage.saving") : t("profilePage.saveBtn")}
          </button>
        </form>

        <DeleteAccountSection hasPassword={pwStatus.hasPassword}/>
      </div>
    </div>
  );
}

function ChangePasswordCard({ status, onChanged }) {
  const { t } = useTranslation();
  const { hasPassword, temporary } = status;
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setErr(""); setOk(false);
    if (hasPassword && !current) { setErr(t("passwordChange.currentRequired", "Enter your current password.")); return; }
    if (next.length < 8) { setErr("New password must be at least 8 characters."); return; }
    if (next !== confirm) { setErr("Passwords don't match."); return; }
    setSaving(true);
    try {
      const token = localStorage.getItem("wc4a_token");
      const res = await fetch(`${API}/company/employee/change-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(hasPassword ? { current_password: current, new_password: next } : { new_password: next }),
      });
      const json = await res.json();
      if (!res.ok) { setErr(json.detail || "Couldn't update password."); return; }
      setOk(true);
      setCurrent(""); setNext(""); setConfirm("");
      onChanged();
    } catch { setErr("Couldn't reach the server."); }
    finally { setSaving(false); }
  };

  return (
    <div className="pp-card">
      <p className="pp-sec">{hasPassword ? "Change Password" : t("passwordChange.setTitle", "Set Password")}</p>
      <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"#6b7688",margin:"0 0 14px"}}>
        {hasPassword
          ? t("passwordChange.changeHint", "Enter your current password to set a new one. If you've forgotten it, log out and use \"Forgot Patient ID / password?\" on the login page.")
          : t("passwordChange.setHint", "Your account doesn't have a password yet. Set one below to log in with your Patient ID.")}
      </p>
      {/* Not a <form>: this card sits inside the profile form. */}
      <div onKeyDown={(e) => { if (e.key === "Enter" && e.target.tagName === "INPUT") submit(e); }}>
        <div className="pp-grid">
          {hasPassword && (
            <div className="pp-full">
              <label className="pp-lbl" htmlFor="patient-profile-current-password">
                {temporary ? t("passwordChange.tempLabelTitle", "Temporary Password") : t("passwordChange.currentLabel", "Current Password")}
              </label>
              <input id="patient-profile-current-password" type="password" className="pp-inp" autoComplete="current-password"
                value={current} onChange={(e) => setCurrent(e.target.value)}/>
            </div>
          )}
          <div>
            <label className="pp-lbl" htmlFor="patient-profile-new-password">New Password</label>
            <input id="patient-profile-new-password" type="password" className="pp-inp"
              value={next} onChange={(e) => setNext(e.target.value)} placeholder="At least 8 characters"/>
          </div>
          <div>
            <label className="pp-lbl" htmlFor="patient-profile-confirm-password">Confirm New Password</label>
            <input id="patient-profile-confirm-password" type="password" className="pp-inp"
              value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Re-enter new password"/>
          </div>
        </div>
        {err && <p style={{fontFamily:"'Inter',sans-serif",color:"#dc2626",fontSize:"12.5px",margin:"10px 0 0"}}>⚠ {err}</p>}
        {ok && <p style={{fontFamily:"'Inter',sans-serif",color:"#15803d",fontSize:"12.5px",margin:"10px 0 0"}}>✅ Password updated.</p>}
        <button type="button" onClick={submit} disabled={saving} style={{marginTop:"14px",background:"var(--wc-navy)",color:"#fff",
          border:"none",borderRadius:"9px",padding:"11px 22px",fontFamily:"'Inter',sans-serif",
          fontWeight:700,fontSize:"13.5px",cursor:saving?"default":"pointer",opacity:saving?0.6:1}}>
          {saving ? "Updating…" : "Update Password"}
        </button>
      </div>
    </div>
  );
}
