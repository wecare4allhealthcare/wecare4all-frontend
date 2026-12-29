/**
 * doctor/Profile.jsx — Doctor edits their own profile directly.
 * Everything is self-editable except Consultation Fee, which stays
 * admin-controlled (a separate, more financially/dispute-sensitive
 * category than a doctor correcting their own bio or qualifications).
 * Doctor can also change their own password here.
 */
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

const G = `
.dp{font-family:'Inter',sans-serif;color:#1e293b;background:#f0f6fc;min-height:100vh;}
.dp *{box-sizing:border-box;} .dp a{text-decoration:none;}
.dp h1,.dp h2{font-family:'Manrope',sans-serif;}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes fadeUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
.dp-inp{width:100%;border:1.5px solid var(--wc-border);border-radius:9px;padding:11px 13px;
  font-family:'Inter',sans-serif;font-size:14px;color:#1e293b;background:var(--wc-warm-white);
  outline:none;transition:all .2s;-webkit-appearance:none;}
.dp-inp:focus{border-color:var(--wc-teal);background:#fff;box-shadow:0 0 0 3px rgba(3,105,161,.09);}
.dp-inp:disabled{background:#f1f5f9;color:#6b7688;cursor:not-allowed;}
.dp-lbl{display:block;font-size:12px;font-weight:600;color:#374151;margin-bottom:5px;}
.dp-card{background:#fff;border:1px solid var(--wc-border);border-radius:14px;padding:20px;margin-bottom:14px;animation:fadeUp .4s ease forwards;}
.dp-sec{font-family:'Inter',sans-serif;font-size:11px;font-weight:700;color:var(--wc-teal);
  letter-spacing:1.5px;text-transform:uppercase;padding-bottom:8px;
  border-bottom:1.5px solid var(--wc-border);margin-bottom:16px;}
.dp-grid{display:grid;grid-template-columns:1fr;gap:12px;}
@media(min-width:700px){
  /* Was min-width:560px — many Android phones report CSS viewport
     widths right around/above that (screenshot feedback, Aug 2026:
     Sub-Specialization placeholder "e.g. Internal Medicine" visibly
     cut to "e.g. Inte" in a squeezed 2-column layout on a phone).
     700px keeps this single-column on essentially every phone,
     2-column only kicking in on tablets and up. */
  .dp-grid{grid-template-columns:1fr 1fr;}
  .dp-full{grid-column:span 2;}
}
`;

// Specialization options now come live from GET /specialties (see
// useEffect below) instead of a hardcoded list here. The hardcoded
// version drifted out of sync with whatever admin actually configured
// in Admin → Specialties — e.g. a specialty saved there with different
// casing than this list wouldn't match any <option>, so the dropdown
// would silently show "Select" even though a value was set.

export default function DoctorProfile() {
  const { user } = useAuth();
  const [form, setForm] = useState({
    full_name:"", specializations:[], sub_specialization:"",
    qualification:"", registration_number:"", certifications:"", awards:"",
    experience_yrs:"", phone:"", location:"",
    details:"", available_online:true, available_home:false, available_in_person:false,
  });
  const [pwd, setPwd] = useState({ current:"", new_password:"", confirm:"" });
  const [fetching, setFetching] = useState(true);
  const [photoUrl, setPhotoUrl]       = useState("");
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoErr, setPhotoErr] = useState("");
  const [accountActive, setAccountActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved,  setSaved]  = useState(false);
  const [saveErr, setSaveErr] = useState("");
  const [pwdSaving,setPwdSaving]= useState(false);
  const [pwdSaved, setPwdSaved] = useState(false);
  const [pwdErr,   setPwdErr]   = useState("");
  const [specs, setSpecs] = useState(null); // live list from GET /specialties
  const [specOpen, setSpecOpen] = useState(false);

  useEffect(() => {
    document.title = "Doctor Profile — We Care 4 'all'";
    fetchProfile();
    (async () => {
      try {
        const res  = await fetch(`${API}/specialties`);
        const json = await res.json();
        setSpecs((json.specialties || []).map(s => s.name));
      } catch { setSpecs([]); }
    })();
  }, []);

  const fetchProfile = async () => {
    setFetching(true);
    try {
      const token = localStorage.getItem("wc4a_token");
      const ctrl  = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 12000); // 12s timeout
      const res   = await fetch(`${API}/doctors/my-profile`, {
        headers: { Authorization:`Bearer ${token}` },
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const d = await res.json();
        setForm({
          full_name:        d.full_name        || "",
          // Aug 2026 (client request — multiple specializations per
          // doctor): specializations is now an array; fall back to the
          // legacy single value for a doctor whose array hasn't been
          // populated yet (shouldn't normally happen after
          // migration_019's backfill, but defensive).
          specializations:  (d.specializations && d.specializations.length ? d.specializations : [d.specialization]).filter(Boolean),
          sub_specialization:d.sub_specialization||"",
          qualification:    d.qualification    || "",
          registration_number: d.registration_number || "",
          certifications:   d.certifications    || "",
          awards:           d.awards            || "",
          experience_yrs:   d.experience_yrs   || "",
          phone:            d.phone            || "",
          location:         d.location         || "",
          details:          d.details          || "",
          available_online: d.available_online !== false,
          available_home:   d.available_home   === true,
          available_in_person: d.available_in_person === true,
        });
        if (d.photo_url) setPhotoUrl(d.photo_url);
        setAccountActive(d.is_active !== false);
      }
    } catch {}
    finally { setFetching(false); }
  };

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const saveProfile = async () => {
    setSaving(true); setSaveErr(""); setSaved(false);
    if (!form.specializations || form.specializations.length===0) {
      setSaveErr("Please select at least one specialization.");
      setSaving(false);
      return;
    }
    try {
      const token = localStorage.getItem("wc4a_token");
      const res = await fetch(`${API}/doctors/my-profile`, {
        method: "PUT",
        headers: { "Content-Type":"application/json", Authorization:`Bearer ${token}` },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.detail || "Failed to save");
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (ex) {
      setSaveErr(ex.message);
    } finally {
      setSaving(false);
    }
  };

  const handlePwdChange = async (e) => {
    e.preventDefault(); setPwdErr(""); setPwdSaved(false);
    if (!pwd.current)      { setPwdErr("Current password required"); return; }
    if (!pwd.new_password) { setPwdErr("New password required"); return; }
    if (pwd.new_password.length < 8) { setPwdErr("New password must be at least 8 characters"); return; }
    if (pwd.new_password !== pwd.confirm) { setPwdErr("Passwords don't match"); return; }
    setPwdSaving(true);
    try {
      const token = localStorage.getItem("wc4a_token");
      const res   = await fetch(`${API}/doctors/change-password`, {
        method:"POST",
        headers:{"Content-Type":"application/json", Authorization:`Bearer ${token}`},
        body: JSON.stringify({ current_password:pwd.current, new_password:pwd.new_password }),
      });
      if (!res.ok) { const j=await res.json(); throw new Error(j.detail||"Failed"); }
      setPwdSaved(true);
      setPwd({ current:"", new_password:"", confirm:"" });
      setTimeout(()=>setPwdSaved(false), 3000);
    } catch(ex) { setPwdErr(ex.message); }
    finally { setPwdSaving(false); }
  };

  if (fetching) return (
    <div className="dp" style={{display:"flex",alignItems:"center",justifyContent:"center",minHeight:"100vh"}}>
      <style>{G}</style>
      <div style={{textAlign:"center"}}>
        <div style={{width:"36px",height:"36px",border:"3px solid var(--wc-border)",
          borderTop:"3px solid var(--wc-teal)",borderRadius:"50%",
          animation:"spin .8s linear infinite",margin:"0 auto 12px"}}/>
        <p style={{fontFamily:"'Inter',sans-serif",color:"#6b7688"}}>Loading profile…</p>
      </div>
    </div>
  );

  const uploadPhoto = async (file) => {
    if (!file) return;
    setPhotoUploading(true);
    setPhotoErr("");
    try {
      const fd    = new FormData(); fd.append("file", file);
      const token = localStorage.getItem("wc4a_token");
      const res   = await fetch(`${API}/doctors/my-profile/photo`, {
        method:"POST", headers:{ Authorization:`Bearer ${token}` }, body:fd,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.detail || "Photo upload failed");
      if (json.photo_url) setPhotoUrl(json.photo_url);
    } catch (ex) {
      setPhotoErr(ex.message || "Photo upload failed");
    }
    finally { setPhotoUploading(false); }
  };

  return (
    <div className="dp">
      <style>{G}</style>
      {/* Header */}
      <div style={{background:"linear-gradient(135deg,var(--wc-navy),var(--wc-navy-mid))",padding:"20px 20px 24px"}}>
        <div style={{maxWidth:"720px",margin:"0 auto",display:"flex",
          justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:"12px"}}>
          <div>
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",
              color:"rgba(255,255,255,.6)",marginBottom:"3px",textTransform:"uppercase",letterSpacing:"1px"}}>
              Doctor Profile
            </p>
            <h1 style={{fontSize:"clamp(18px,3vw,24px)",fontWeight:"700",color:"#fff",margin:0}}>
              {form.full_name ? form.full_name : user?.name || ""}
            </h1>
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",margin:"6px 0 0",
              color: accountActive ? "rgba(255,255,255,.85)" : "#fecaca"}}>
              {accountActive ? "Account status: Active" : "Account status: Inactive — contact admin"}
            </p>
          </div>
          <Link to="/doctor/dashboard" style={{padding:"9px 18px",borderRadius:"8px",
            background:"rgba(255,255,255,.12)",border:"1px solid rgba(255,255,255,.22)",
            color:"#fff",fontFamily:"'Inter',sans-serif",fontWeight:"500",fontSize:"13px"}}>
            ← Dashboard
          </Link>
        </div>
      </div>

      <div style={{maxWidth:"720px",margin:"0 auto",padding:"20px 16px 40px"}}>
        {/* Info box (consultation-fee note) removed per client request,
            Aug 2026 — "don't show that inform msg about consultation
            fees, remove it". */}
        <div>
          <div className="dp-card">
            {/* Photo Upload */}
            <div className="dp-card" style={{marginBottom:"14px"}}>
              <p className="dp-sec">Profile Photo</p>
              <div style={{display:"flex",alignItems:"center",gap:"20px",flexWrap:"wrap"}}>
                <div style={{width:"90px",height:"90px",borderRadius:"50%",overflow:"hidden",
                  border:"3px solid var(--wc-border)",background:"#f1f5f9",flexShrink:0,
                  display:"flex",alignItems:"center",justifyContent:"center"}}>
                  {photoUrl
                    ? <img loading="lazy" src={photoUrl} alt="Profile"
                        style={{width:"100%",height:"100%",objectFit:"cover"}}/>
                    : <span style={{fontFamily:"'Manrope',sans-serif",
                        fontSize:"36px",fontWeight:"700",color:"#6b7688"}}>
                        {(form.full_name||"D")[0].toUpperCase()}
                      </span>
                  }
                </div>
                <div>
                  <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",
                    fontWeight:"600",color:"var(--wc-navy)",margin:"0 0 4px"}}>
                    {photoUrl ? "Change Profile Photo" : "Upload Profile Photo"}
                  </p>
                  <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11.5px",
                    color:"#6b7688",margin:"0 0 10px"}}>
                    JPEG, PNG or WebP · Shown on your public profile
                  </p>
                  <label style={{display:"inline-flex",alignItems:"center",gap:"8px",
                    padding:"9px 20px",borderRadius:"9px",cursor:"pointer",
                    background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",
                    color:"#fff",fontFamily:"'Inter',sans-serif",
                    fontWeight:"700",fontSize:"13px",
                    opacity:photoUploading?0.7:1,pointerEvents:photoUploading?"none":"auto"}}>
                    {photoUploading ? "⏳ Uploading…" : "📷 Choose Photo"}
                    <input type="file" accept="image/jpeg,image/png,image/webp"
                      style={{display:"none"}}
                      onChange={e=>e.target.files[0]&&uploadPhoto(e.target.files[0])}/>
                  </label>
                  {photoErr && <p style={{fontFamily:"'Inter',sans-serif",color:"#dc2626",
                    fontSize:"12px",margin:"8px 0 0"}}>⚠ {photoErr}</p>}
                </div>
              </div>
            </div>

            <p className="dp-sec">Professional Details</p>
            <div className="dp-grid">
              <div className="dp-full">
                <label className="dp-lbl" htmlFor="doctor-profile-full-name">Full Name</label>
                <input id="doctor-profile-full-name" value={form.full_name} onChange={e=>set("full_name", e.target.value)}
                  className="dp-inp" placeholder="Dr. Full Name"/>
              </div>
              <div className="dp-full">
                <label className="dp-lbl" htmlFor="doctor-profile-specialization">Specialization</label>
                {/* Aug 2026 (client request — multiple specializations
                    per doctor): checkbox multi-select with selected
                    items shown as removable chips, same pattern as the
                    admin dashboard's MultiSpecializationSelect
                    (shared.jsx) but reading the public /specialties
                    list already fetched above (`specs`) instead of the
                    admin-only endpoint — a doctor's own token isn't an
                    admin token, and doctors shouldn't be able to create
                    new specialties, only pick from the existing list. */}
                <div style={{ display:"flex", flexWrap:"wrap", gap:"6px", marginBottom: form.specializations.length ? "8px" : 0 }}>
                  {form.specializations.map(name => (
                    <span key={name} style={{
                      display:"inline-flex", alignItems:"center", gap:"6px",
                      background:"#ecfdf5", border:"1px solid #a7f3d0", borderRadius:"999px",
                      padding:"4px 6px 4px 12px", fontSize:"12.5px", fontFamily:"'Inter',sans-serif",
                      fontWeight:600, color:"#065f46",
                    }}>
                      {name}
                      <button type="button" onClick={() => set("specializations", form.specializations.filter(s => s !== name))}
                        aria-label={`Remove ${name}`}
                        style={{ background:"none", border:"none", cursor:"pointer", color:"#065f46",
                          fontSize:"14px", lineHeight:1, padding:"2px 4px" }}>×</button>
                    </span>
                  ))}
                </div>
                <button type="button" id="doctor-profile-specialization" onClick={() => setSpecOpen(o => !o)}
                  disabled={specs===null} className="dp-inp" style={{ textAlign:"left", cursor:"pointer" }}>
                  {specs===null ? "Loading…" : form.specializations.length ? "+ Add another specialization…" : "Select specialization(s)…"}
                </button>
                {specOpen && (
                  <div style={{ position:"relative" }}>
                    <div style={{ position:"absolute", zIndex:50, top:"4px", left:0, right:0,
                      background:"#fff", border:"1px solid #d1d5db", borderRadius:"8px",
                      boxShadow:"0 12px 28px rgba(0,0,0,.14)", maxHeight:"240px", overflowY:"auto", padding:"6px" }}>
                      {form.specializations.filter(v => specs && !specs.some(s=>s.toLowerCase()===v.toLowerCase())).map(name => (
                        <label key={name} style={{ display:"flex", alignItems:"center", gap:"8px",
                          padding:"7px 10px", fontSize:"13.5px", fontFamily:"'Inter',sans-serif",
                          color:"#92400e", cursor:"pointer" }}>
                          <input type="checkbox" checked
                            onChange={() => set("specializations", form.specializations.filter(s => s !== name))} />
                          {name} (not in list)
                        </label>
                      ))}
                      {(specs||[]).map(s => (
                        <label key={s} style={{ display:"flex", alignItems:"center", gap:"8px",
                          padding:"7px 10px", fontSize:"13.5px", fontFamily:"'Inter',sans-serif",
                          color:"#374151", cursor:"pointer" }}>
                          <input type="checkbox"
                            checked={form.specializations.some(v=>v.toLowerCase()===s.toLowerCase())}
                            onChange={() => {
                              const has = form.specializations.some(v=>v.toLowerCase()===s.toLowerCase());
                              set("specializations", has
                                ? form.specializations.filter(v=>v.toLowerCase()!==s.toLowerCase())
                                : [...form.specializations, s]);
                            }} />
                          {s}
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div>
                <label className="dp-lbl" htmlFor="doctor-profile-sub-specialization">Sub-Specialization</label>
                <input id="doctor-profile-sub-specialization" value={form.sub_specialization} onChange={e=>set("sub_specialization", e.target.value)}
                  className="dp-inp" placeholder="e.g. Interventional Cardiology"/>
              </div>
              <div>
                <label className="dp-lbl" htmlFor="doctor-profile-qualification">Qualification</label>
                <input id="doctor-profile-qualification" value={form.qualification} onChange={e=>set("qualification", e.target.value)}
                  className="dp-inp" placeholder="MBBS, MD"/>
              </div>
              <div>
                <label className="dp-lbl" htmlFor="doctor-profile-registration-number">Registration Number</label>
                <input id="doctor-profile-registration-number" value={form.registration_number} onChange={e=>set("registration_number", e.target.value)}
                  className="dp-inp" placeholder="Not set"/>
              </div>
              <div style={{gridColumn:"span 2"}}>
                <label className="dp-lbl" htmlFor="doctor-profile-certifications">Certifications</label>
                <input id="doctor-profile-certifications" value={form.certifications} onChange={e=>set("certifications", e.target.value)}
                  className="dp-inp" placeholder="Not set"/>
              </div>
              <div style={{gridColumn:"span 2"}}>
                <label className="dp-lbl" htmlFor="doctor-profile-awards">Awards</label>
                <input id="doctor-profile-awards" value={form.awards} onChange={e=>set("awards", e.target.value)}
                  className="dp-inp" placeholder="Not set"/>
              </div>
              <div>
                <label className="dp-lbl" htmlFor="doctor-profile-experience-years">Experience (years)</label>
                <input id="doctor-profile-experience-years" type="number" value={form.experience_yrs} onChange={e=>set("experience_yrs", e.target.value)}
                  onWheel={e=>e.currentTarget.blur()}
                  className="dp-inp" placeholder="10" min="0"/>
              </div>
              <div>
                <label className="dp-lbl" htmlFor="doctor-profile-phone">Phone</label>
                <input id="doctor-profile-phone" type="tel" value={form.phone} onChange={e=>set("phone", e.target.value)}
                  className="dp-inp" placeholder="90XXXXXXXX"/>
              </div>
              <div>
                <label className="dp-lbl" htmlFor="doctor-profile-location-clinic">Location / Clinic</label>
                <input id="doctor-profile-location-clinic" value={form.location} onChange={e=>set("location", e.target.value)}
                  className="dp-inp" placeholder="Chennai, Tamil Nadu"/>
              </div>
              <div className="dp-full" style={{gridColumn:"1 / -1"}}>
                <label className="dp-lbl" htmlFor="doctor-profile-about-bio">About / Bio</label>
                <textarea id="doctor-profile-about-bio" value={form.details} onChange={e=>set("details", e.target.value)}
                  className="dp-inp" rows={3} style={{resize:"vertical"}}
                  placeholder="Brief description for patients…"/>
              </div>
              <div className="dp-full">
                <p className="dp-lbl">Availability</p>
                <div style={{display:"flex",gap:"20px",flexWrap:"wrap"}}>
                  {[["available_online","🎥 Video Consultations"],
                    ["available_in_person","🏥 In-Person"],
                    ["available_home","🏠 Home Visits"]].map(([k,l])=>(
                    <label key={k} style={{display:"flex",alignItems:"center",gap:"8px",
                      fontFamily:"'Inter',sans-serif",cursor:"pointer",
                      fontSize:"14px",fontWeight:"500",color:"#374151"}}>
                      <input type="checkbox" checked={form[k]} onChange={e=>set(k, e.target.checked)}
                        style={{width:"16px",height:"16px"}}/>
                      {l}
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {saveErr && <p style={{fontFamily:"'Inter',sans-serif",color:"#dc2626",
              fontSize:"13px",margin:"14px 0 0"}}>⚠ {saveErr}</p>}
            {saved && <p style={{fontFamily:"'Inter',sans-serif",color:"#15803d",
              fontSize:"13px",margin:"14px 0 0"}}>✅ Profile updated successfully!</p>}
            <button onClick={saveProfile} disabled={saving}
              style={{marginTop:"16px",background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",
                color:"#fff",fontFamily:"'Inter',sans-serif",fontWeight:"700",
                fontSize:"14px",padding:"12px 24px",borderRadius:"9px",border:"none",
                cursor:saving?"not-allowed":"pointer",opacity:saving?0.7:1,
                boxShadow:"0 4px 14px rgba(91,158,50,.3)"}}>
              {saving ? "Saving…" : "Save Changes →"}
            </button>
          </div>
        </div>

        {/* Change Password */}
        <form onSubmit={handlePwdChange} style={{marginTop:"20px"}}>
          <div className="dp-card">
            <p className="dp-sec">Change Password</p>
            <div className="dp-grid">
              <div className="dp-full">
                <label className="dp-lbl" htmlFor="doctor-profile-current-password">Current Password</label>
                <input id="doctor-profile-current-password" type="password" value={pwd.current}
                  onChange={e=>setPwd(p=>({...p,current:e.target.value}))}
                  className="dp-inp" placeholder="Your current password"/>
              </div>
              <div>
                <label className="dp-lbl" htmlFor="doctor-profile-new-password">New Password</label>
                <input id="doctor-profile-new-password" type="password" value={pwd.new_password}
                  onChange={e=>setPwd(p=>({...p,new_password:e.target.value}))}
                  className="dp-inp" placeholder="Min 8 characters"/>
              </div>
              <div>
                <label className="dp-lbl" htmlFor="doctor-profile-confirm-new-password">Confirm New Password</label>
                <input id="doctor-profile-confirm-new-password" type="password" value={pwd.confirm}
                  onChange={e=>setPwd(p=>({...p,confirm:e.target.value}))}
                  className="dp-inp" placeholder="Re-enter new password"/>
              </div>
            </div>
            {pwdErr && <p style={{fontFamily:"'Inter',sans-serif",color:"#dc2626",
              fontSize:"13px",margin:"10px 0 0"}}>⚠ {pwdErr}</p>}
            {pwdSaved && <p style={{fontFamily:"'Inter',sans-serif",color:"#15803d",
              fontSize:"13px",margin:"10px 0 0"}}>✅ Password changed successfully!</p>}
            <button type="submit" disabled={pwdSaving}
              style={{...{},marginTop:"14px",background:"linear-gradient(135deg,#374151,#1f2937)",
                color:"#fff",fontFamily:"'Inter',sans-serif",fontWeight:"700",
                fontSize:"14px",padding:"12px 24px",borderRadius:"9px",border:"none",
                cursor:"pointer",boxShadow:"0 4px 14px rgba(31,41,55,.3)"}}>
              {pwdSaving?"Changing…":"Change Password →"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
