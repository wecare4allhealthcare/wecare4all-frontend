/**
 * hospital/Dashboard.jsx — the real hospital panel, replacing the old
 * token-link portal as the primary way a hospital manages their
 * presence. Three tabs: Profile, Photos, Commissions.
 */
import { useEffect, useState, useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import ManualUpiPayment from "../../components/ManualUpiPayment";
import { loadRazorpayScript, openRazorpayCheckout, razorpayFailureMessage } from "../../utils/razorpayCheckout";
import { hospitalFetch } from "./hospitalFetch";
import HospitalLogo from "../../components/HospitalLogo";
import RolePill from "../../components/RolePill";
import HospitalDoctorsRoster from "../../components/HospitalDoctorsRoster";
import { isRosterTier, normalizeHospitalDoctors } from "../../utils/hospitalDoctors";

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

const G = `
.hd{font-family:'Inter',sans-serif;color:var(--wc-charcoal);background:var(--wc-page-bg);min-height:100vh;}
.hd *{box-sizing:border-box;}
.hd h1,.hd h2{font-family:'Manrope',sans-serif;}
@keyframes spin{to{transform:rotate(360deg)}}
.hd-inp{width:100%;border:1.5px solid var(--wc-border);border-radius:9px;padding:10px 13px;
  font-family:'Inter',sans-serif;font-size:14px;color:#1e293b;background:var(--wc-warm-white);
  outline:none;transition:all .2s;}
.hd-inp:focus{border-color:var(--wc-green);background:#fff;box-shadow:0 0 0 3px rgba(91,158,50,.09);}
.hd-inp:disabled{background:#f1f5f9;color:#6b7688;cursor:not-allowed;}
.hd-lbl{display:block;font-size:12px;font-weight:600;color:#374151;margin-bottom:5px;}
.hd-tab{padding:9px 18px;border-radius:8px;border:none;background:transparent;
  font-family:'Inter',sans-serif;font-weight:600;font-size:13px;color:var(--wc-muted);cursor:pointer;
  text-decoration:none;display:inline-block;}
.hd-tab.active{background:var(--wc-navy);color:#fff;}
.hd-btn{background:linear-gradient(135deg,var(--wc-green),var(--wc-green-dark));color:#fff;
  font-family:'Inter',sans-serif;font-weight:700;font-size:14px;
  padding:12px 24px;border-radius:9px;border:none;cursor:pointer;
  box-shadow:0 4px 16px rgba(91,158,50,.30);}
.hd-btn:disabled{opacity:.6;cursor:not-allowed;}
.hd-card{background:#fff;border:1px solid var(--wc-border);border-radius:14px;padding:20px;}
@media (max-width:640px){
  .hd-card{padding:14px;}
  .hd-tab{padding:8px 13px;font-size:12px;}
  .hd-btn{width:100%;padding:12px 18px;}
  .hd-span-2{grid-column:1 / -1 !important;}
  .hd-head{align-items:flex-start !important;}
  .hd-head-actions{width:100%;}
  .hd-head-actions a,.hd-head-actions button,.hd-head-actions .hd-tab{flex:1;text-align:center;justify-content:center;}
}
@media (max-width:420px){
  .hd h1{font-size:19px !important;}
}
`;

const TIER_META = {
  basic:      { label: "Basic Association", color: "var(--wc-muted)" },
  growth:     { label: "Growth Partner",    color: "var(--wc-green)" },
  strategic:  { label: "Strategic Partner", color: "var(--wc-teal)" },
};

function listToText(value) {
  if (Array.isArray(value)) {
    return value.map(item => (typeof item === "string" ? item : (item?.name || item?.specialty || ""))).filter(Boolean).join(", ");
  }
  return value || "";
}


function ProfileTab({ profile, token, onUpdated }) {
  const [form, setForm] = useState({
    contact_person: profile.contact_person || "",
    designation:    profile.designation || "",
    mobile:         profile.mobile || "",
    website:        profile.website || "",
    notes:          profile.notes || "",
    city:           profile.city || "",
    address:        profile.address || "",
    state:          profile.state || "",
    pincode:        profile.pincode || "",
    emergency_contact: profile.emergency_contact || "",
    specialties:    listToText(profile.specialties),
    accreditations: listToText(profile.accreditations),
    infrastructure: listToText(profile.infrastructure),
    key_specialists: normalizeHospitalDoctors(profile.key_specialists),
    ins_status:     profile.ins_status || "",
    ins_list:       profile.ins_list || "",
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState("");
  const [logoUrl, setLogoUrl] = useState(profile.logo_url || "");
  const [logoBusy, setLogoBusy] = useState(false);
  const logoRef = useRef(null);

  const set = (k,v) => setForm(p=>({...p,[k]:v}));

  const handleSave = async (e) => {
    e.preventDefault(); setErr(""); setSaved(false); setSaving(true);
    try {
      const res = await hospitalFetch(`${API}/hospital/my-profile`, {
        method: "PUT",
        headers: { "Content-Type":"application/json", Authorization:`Bearer ${token}` },
        body: JSON.stringify({
          ...form,
          key_specialists: isRosterTier(profile.tier)
            ? normalizeHospitalDoctors(form.key_specialists).filter((d) => d.name)
            : undefined,
        }),
      });
      if (!res.ok) { const j = await res.json(); throw new Error(j.detail || "Couldn't save"); }
      setSaved(true);
      onUpdated();
      setTimeout(()=>setSaved(false), 3000);
    } catch (ex) { setErr(ex.message); }
    finally { setSaving(false); }
  };

  const handleLogo = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr("");
    if (!["image/jpeg","image/png","image/webp"].includes(file.type)) {
      setErr("Logo must be a JPEG, PNG, or WebP image"); e.target.value=""; return;
    }
    if (file.size > 5*1024*1024) {
      setErr("Logo must be under 5MB"); e.target.value=""; return;
    }
    setLogoBusy(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await hospitalFetch(`${API}/hospital/my-profile/logo`, {
        method: "POST",
        headers: { Authorization:`Bearer ${token}` },
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.detail || "Couldn't upload logo");
      setLogoUrl(json.logo_url || "");
      onUpdated();
    } catch (ex) { setErr(ex.message); }
    finally { setLogoBusy(false); e.target.value=""; }
  };

  const handleRemoveLogo = async () => {
    if (logoBusy) return;
    setLogoBusy(true); setErr("");
    try {
      const res = await hospitalFetch(`${API}/hospital/my-profile/logo`, {
        method: "DELETE",
        headers: { Authorization:`Bearer ${token}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.detail || "Couldn't remove logo");
      setLogoUrl("");
      onUpdated();
    } catch (ex) { setErr(ex.message); }
    finally { setLogoBusy(false); }
  };

  return (
    <div className="hd-card">
      <h3 style={{fontSize:"18px",fontWeight:"700",color:"var(--wc-navy)",marginBottom:"4px"}}>Hospital Profile</h3>
      <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",color:"#6b7688",marginBottom:"18px"}}>
        Hospital name, partnership tier, and commission rate stay managed by our team. You can update city, address, specialties, facilities, emergency contact, accreditations, doctors/departments, insurance list, and your logo.
      </p>

      <div style={{display:"flex",gap:"14px",alignItems:"center",flexWrap:"wrap",marginBottom:"18px"}}>
        <HospitalLogo logoUrl={logoUrl} name={profile.hospital_name} size={64} rounded={14} />
        <div>
          <input ref={logoRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={handleLogo}/>
          <button type="button" className="hd-btn" disabled={logoBusy} onClick={()=>logoRef.current?.click()}
            style={{padding:"9px 16px",fontSize:"13px"}}>
            {logoBusy ? "Uploading…" : (logoUrl ? "Replace Logo" : "Upload Logo")}
          </button>
          {logoUrl && (
            <button type="button" disabled={logoBusy} onClick={handleRemoveLogo}
              style={{marginLeft:"8px",padding:"9px 14px",borderRadius:"8px",border:"1.5px solid var(--wc-border)",
                background:"#fff",cursor:"pointer",fontFamily:"'Inter',sans-serif",fontWeight:600,fontSize:"13px"}}>
              Remove
            </button>
          )}
        </div>
      </div>

      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(150px,100%),1fr))",gap:"14px",marginBottom:"16px"}}>
        <div>
          <label className="hd-lbl" htmlFor="hospital-dashboard-hospital-name">Hospital Name</label>
          <input id="hospital-dashboard-hospital-name" className="hd-inp" value={profile.hospital_name || ""} disabled/>
        </div>
        <div>
          <label className="hd-lbl" htmlFor="hospital-dashboard-partnership-tier">Partnership Tier</label>
          <input id="hospital-dashboard-partnership-tier" className="hd-inp" value={TIER_META[profile.tier]?.label || profile.tier} disabled/>
        </div>
      </div>

      <form onSubmit={handleSave}>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(150px,100%),1fr))",gap:"14px",marginBottom:"14px"}}>
          <div>
            <label className="hd-lbl" htmlFor="hospital-dashboard-contact-person">Contact Person</label>
            <input id="hospital-dashboard-contact-person" className="hd-inp" value={form.contact_person} onChange={e=>set("contact_person",e.target.value)}/>
          </div>
          <div>
            <label className="hd-lbl" htmlFor="hospital-dashboard-designation">Designation</label>
            <input id="hospital-dashboard-designation" className="hd-inp" value={form.designation} onChange={e=>set("designation",e.target.value)}/>
          </div>
          <div>
            <label className="hd-lbl" htmlFor="hospital-dashboard-mobile">Mobile</label>
            <input id="hospital-dashboard-mobile" className="hd-inp" value={form.mobile} onChange={e=>set("mobile",e.target.value)}/>
          </div>
          <div>
            <label className="hd-lbl" htmlFor="hospital-dashboard-website">Website</label>
            <input id="hospital-dashboard-website" className="hd-inp" value={form.website} onChange={e=>set("website",e.target.value)} placeholder="https://"/>
          </div>
          <div>
            <label className="hd-lbl" htmlFor="hospital-dashboard-city">City</label>
            <input id="hospital-dashboard-city" className="hd-inp" value={form.city} onChange={e=>set("city",e.target.value)}/>
          </div>
          <div>
            <label className="hd-lbl" htmlFor="hospital-dashboard-state">State</label>
            <input id="hospital-dashboard-state" className="hd-inp" value={form.state} onChange={e=>set("state",e.target.value)}/>
          </div>
          <div>
            <label className="hd-lbl" htmlFor="hospital-dashboard-pincode">Pincode</label>
            <input id="hospital-dashboard-pincode" className="hd-inp" value={form.pincode} onChange={e=>set("pincode",e.target.value)}/>
          </div>
          <div>
            <label className="hd-lbl" htmlFor="hospital-dashboard-emergency">Emergency Contact</label>
            <input id="hospital-dashboard-emergency" className="hd-inp" value={form.emergency_contact} onChange={e=>set("emergency_contact",e.target.value)}/>
          </div>
          <div className="hd-span-2" style={{gridColumn:"1 / -1"}}>
            <label className="hd-lbl" htmlFor="hospital-dashboard-address">Address</label>
            <input id="hospital-dashboard-address" className="hd-inp" value={form.address} onChange={e=>set("address",e.target.value)}/>
          </div>
          <div className="hd-span-2" style={{gridColumn:"1 / -1"}}>
            <label className="hd-lbl" htmlFor="hospital-dashboard-specialties">Specialties</label>
            <input id="hospital-dashboard-specialties" className="hd-inp" value={form.specialties} onChange={e=>set("specialties",e.target.value)} placeholder="Cardiology, Orthopaedics"/>
          </div>
          <div className="hd-span-2" style={{gridColumn:"1 / -1"}}>
            <label className="hd-lbl" htmlFor="hospital-dashboard-facilities">Facilities</label>
            <input id="hospital-dashboard-facilities" className="hd-inp" value={form.infrastructure} onChange={e=>set("infrastructure",e.target.value)} placeholder="ICU, Pharmacy, Ambulance"/>
          </div>
          <div className="hd-span-2" style={{gridColumn:"1 / -1"}}>
            <label className="hd-lbl" htmlFor="hospital-dashboard-accreditations">Accreditations / NABH</label>
            <input id="hospital-dashboard-accreditations" className="hd-inp" value={form.accreditations} onChange={e=>set("accreditations",e.target.value)} placeholder="NABH, NABL"/>
          </div>
          <div className="hd-span-2" style={{gridColumn:"1 / -1"}}>
            <label className="hd-lbl">Doctors Roster</label>
            {isRosterTier(profile.tier) ? (
              <HospitalDoctorsRoster value={form.key_specialists} onChange={(v)=>set("key_specialists", v)} />
            ) : (
              <HospitalDoctorsRoster value={[]} disabled lockedNote="The structured doctors roster is available on Growth and Strategic partnership plans." />
            )}
          </div>
          <div>
            <label className="hd-lbl" htmlFor="hospital-dashboard-ins-status">Insurance / Empanelment Status</label>
            <input id="hospital-dashboard-ins-status" className="hd-inp" value={form.ins_status} onChange={e=>set("ins_status",e.target.value)} placeholder="Cashless available"/>
          </div>
          <div className="hd-span-2" style={{gridColumn:"1 / -1"}}>
            <label className="hd-lbl" htmlFor="hospital-dashboard-ins-list">Insurance / Empanelment List</label>
            <textarea id="hospital-dashboard-ins-list" className="hd-inp" rows={2} style={{resize:"vertical"}}
              value={form.ins_list} onChange={e=>set("ins_list",e.target.value)} placeholder="Star Health, CGHS, ESI"/>
          </div>
          <div className="hd-span-2" style={{gridColumn:"1 / -1"}}>
            <label className="hd-lbl" htmlFor="hospital-dashboard-notes">About / Notes</label>
            <textarea id="hospital-dashboard-notes" className="hd-inp" rows={3} style={{resize:"vertical"}}
              value={form.notes} onChange={e=>set("notes",e.target.value)}/>
          </div>
        </div>
        {err && <p style={{color:"#dc2626",fontSize:"13px",fontFamily:"'Inter',sans-serif",marginBottom:"10px"}}>⚠ {err}</p>}
        {saved && <p style={{color:"#15803d",fontSize:"13px",fontFamily:"'Inter',sans-serif",marginBottom:"10px"}}>✅ Saved</p>}
        <button type="submit" disabled={saving} className="hd-btn">{saving ? "Saving…" : "Save Changes"}</button>
      </form>

      <ChangePasswordCard token={token}/>
    </div>
  );
}

function ChangePasswordCard({ token }) {
  const [current, setCurrent] = useState("");
  const [next, setNext]       = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving]   = useState(false);
  const [err, setErr]         = useState("");
  const [saved, setSaved]     = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setErr(""); setSaved(false);
    if (next.length < 8) { setErr("New password must be at least 8 characters"); return; }
    if (next !== confirm) { setErr("Passwords don't match"); return; }
    setSaving(true);
    try {
      const res = await hospitalFetch(`${API}/hospital/change-password`, {
        method: "POST",
        headers: { "Content-Type":"application/json", Authorization:`Bearer ${token}` },
        body: JSON.stringify({ current_password: current, new_password: next }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.detail || "Couldn't update password");
      setCurrent(""); setNext(""); setConfirm("");
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (ex) { setErr(ex.message); }
    finally { setSaving(false); }
  };

  return (
    <div className="hd-card" style={{ marginTop:"18px" }}>
      <h3 style={{fontSize:"18px",fontWeight:"700",color:"var(--wc-navy)",marginBottom:"4px"}}>Change Password</h3>
      <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",color:"#6b7688",marginBottom:"18px"}}>
        Update your login password any time — you don't need to wait until it's forced.
      </p>
      <form onSubmit={submit}>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(150px,100%),1fr))",gap:"14px",marginBottom:"14px"}}>
          <div className="hd-span-2" style={{gridColumn:"1 / -1"}}>
            <label className="hd-lbl" htmlFor="hospital-dashboard-current-password">Current Password</label>
            <input id="hospital-dashboard-current-password" type="password" className="hd-inp" value={current} onChange={e=>setCurrent(e.target.value)}/>
          </div>
          <div>
            <label className="hd-lbl" htmlFor="hospital-dashboard-new-password">New Password</label>
            <input id="hospital-dashboard-new-password" type="password" className="hd-inp" value={next} onChange={e=>setNext(e.target.value)} placeholder="At least 8 characters"/>
          </div>
          <div>
            <label className="hd-lbl" htmlFor="hospital-dashboard-confirm-new-password">Confirm New Password</label>
            <input id="hospital-dashboard-confirm-new-password" type="password" className="hd-inp" value={confirm} onChange={e=>setConfirm(e.target.value)}/>
          </div>
        </div>
        {err && <p style={{color:"#dc2626",fontSize:"13px",fontFamily:"'Inter',sans-serif",marginBottom:"10px"}}>⚠ {err}</p>}
        {saved && <p style={{color:"#15803d",fontSize:"13px",fontFamily:"'Inter',sans-serif",marginBottom:"10px"}}>✅ Password updated</p>}
        <button type="submit" disabled={saving} className="hd-btn">{saving ? "Updating…" : "Update Password"}</button>
      </form>
    </div>
  );
}

function PhotosTab({ profile, token, onUpdated }) {
  const [photos, setPhotos] = useState(profile.photos || []);
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState("");
  const [err, setErr] = useState("");
  const fileRef = useRef(null);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr("");
    if (!["image/jpeg","image/png","image/webp"].includes(file.type)) {
      setErr("Only JPEG, PNG, or WebP images are allowed"); e.target.value=""; return;
    }
    if (file.size > 5*1024*1024) {
      setErr("Image must be under 5MB"); e.target.value=""; return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await hospitalFetch(`${API}/hospital/my-profile/photos`, {
        method: "POST",
        headers: { Authorization:`Bearer ${token}` },
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.detail || "Upload failed");
      setPhotos(json.photos);
      onUpdated();
    } catch (ex) { setErr(ex.message); }
    finally { setUploading(false); e.target.value=""; }
  };

  const handleRemove = async (url) => {
    if (removing) return;
    setRemoving(url); setErr("");
    try {
      const res = await hospitalFetch(`${API}/hospital/my-profile/photos`, {
        method: "DELETE",
        headers: { "Content-Type":"application/json", Authorization:`Bearer ${token}` },
        body: JSON.stringify({ url }),
      });
      const json = await res.json();
      if (res.ok) { setPhotos(json.photos); onUpdated(); }
      else setErr(json.detail || "Couldn't remove photo");
    } catch { setErr("Couldn't remove photo"); }
    finally { setRemoving(""); }
  };

  return (
    <div className="hd-card">
      <h3 style={{fontSize:"18px",fontWeight:"700",color:"var(--wc-navy)",marginBottom:"4px"}}>Hospital Photos</h3>
      <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",color:"#6b7688",marginBottom:"18px"}}>
        Exterior with branding, reception, OT, ICU, patient rooms — used for your public listing.
      </p>
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleUpload} style={{display:"none"}}/>
      <button onClick={()=>fileRef.current?.click()} disabled={uploading} className="hd-btn" style={{marginBottom:"16px"}}>
        {uploading ? "Uploading…" : "📤 Upload Photo"}
      </button>
      {err && <p style={{color:"#dc2626",fontSize:"13px",fontFamily:"'Inter',sans-serif",marginBottom:"12px"}}>⚠ {err}</p>}
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(min(180px,100%),1fr))",gap:"12px"}}>
        {photos.map(url => (
          <div key={url} style={{position:"relative",borderRadius:"10px",overflow:"hidden",
            height:"180px",background:"#f1f5f9",display:"flex",alignItems:"center",justifyContent:"center"}}>
            <img loading="lazy" src={url} alt="" style={{maxWidth:"100%",maxHeight:"100%",width:"auto",height:"auto",display:"block"}}/>
            <button onClick={()=>handleRemove(url)} disabled={!!removing} style={{position:"absolute",top:"6px",right:"6px",
              background:"rgba(0,0,0,.6)",color:"#fff",border:"none",width:"24px",height:"24px",
              borderRadius:"6px",cursor:"pointer",fontSize:"14px"}}>×</button>
          </div>
        ))}
        {photos.length===0 && <p style={{fontFamily:"'Inter',sans-serif",color:"#6b7688",fontSize:"13px"}}>No photos uploaded yet.</p>}
      </div>
    </div>
  );
}

function BillingTab({ profile, token }) {
  const [sub, setSub] = useState(null);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");
  const [showManualUpi, setShowManualUpi] = useState(false);

  const fetchSub = async () => {
    try {
      const res  = await hospitalFetch(`${API}/hospital/my-subscription`, { headers:{ Authorization:`Bearer ${token}` }});
      const json = await res.json();
      setSub(json.subscription);
    } catch { setSub(null); }
  };
  useEffect(() => { fetchSub(); }, []);

  const handlePay = async () => {
    setPaying(true); setError("");
    try {
      // Manual UPI fallback (temporary, while Razorpay is unavailable) —
      // check before ever touching the Razorpay checkout at all.
      const settingsRes = await fetch(`${API}/payment-settings`);
      const settingsJson = await settingsRes.json();
      if (settingsJson.manual_upi_enabled) {
        setShowManualUpi(true);
        setPaying(false);
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded) throw new Error("Failed to load payment gateway. Check your internet.");

      const res = await hospitalFetch(`${API}/hospital/subscription/create-order`, {
        method: "POST", headers: { Authorization:`Bearer ${token}` },
      });
      const order = await res.json();
      if (!res.ok) throw new Error(order.detail || "Order creation failed");

      openRazorpayCheckout({
        order,
        description: `${order.tier === "strategic" ? "Strategic" : "Growth"} Partnership Subscription — ${profile.hospital_name}`,
        onSuccess: async (response) => {
          try {
            const vRes = await hospitalFetch(`${API}/hospital/subscription/verify`, {
              method: "POST",
              headers: { "Content-Type":"application/json", Authorization:`Bearer ${token}` },
              body: JSON.stringify({
                razorpay_order_id:   response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature:  response.razorpay_signature,
              }),
            });
            const vJson = await vRes.json();
            if (!vRes.ok) throw new Error(vJson.detail || "Verification failed");
            fetchSub();
          } catch (ex) {
            setError(`Payment received but verification failed: ${ex.message}. Please contact support.`);
          } finally { setPaying(false); }
        },
        onDismiss: () => {
          setPaying(false);
          setError("Payment window closed. You can try again when ready.");
        },
        onFailed: (response) => {
          setPaying(false);
          setError(razorpayFailureMessage(response));
        },
      });
    } catch (ex) { setError(ex.message); setPaying(false); }
  };

  return (
    <div className="hd-card">
      <h3 style={{fontSize:"18px",fontWeight:"700",color:"var(--wc-navy)",marginBottom:"4px"}}>Billing</h3>
      <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",color:"#6b7688",marginBottom:"18px"}}>
        Growth and Strategic partnerships are individually priced — our team agrees the amount with you directly,
        then it shows here to pay securely online.
      </p>

      {sub===null ? (
        <div style={{background:"var(--wc-sage)",border:"1px solid #86efac",borderRadius:"10px",padding:"16px"}}>
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13.5px",color:"#15803d",margin:0}}>
            ✅ No outstanding payment — your account is in good standing.
          </p>
        </div>
      ) : sub.status==="paid" ? (
        <div style={{background:"var(--wc-sage)",border:"1px solid #86efac",borderRadius:"10px",padding:"16px"}}>
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13.5px",fontWeight:700,color:"#15803d",margin:"0 0 4px"}}>
            ✅ Subscription Active
          </p>
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",color:"#374151",margin:0}}>
            ₹{parseFloat(sub.amount).toLocaleString("en-IN")} / {sub.billing_cycle} — paid{" "}
            {sub.paid_at && new Date(sub.paid_at).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}
          </p>
        </div>
      ) : sub.status==="pending_verification" ? (
        // Fixed (Aug 2026 — "submit reference not saving in hospital
        // panel"): this status has its own real meaning — a UTR
        // reference was ALREADY submitted via ManualUpiPayment and is
        // sitting in admin's queue for approval (see hospital_payments.
        // py's submit_payment_proof, which sets exactly this status).
        // Before this branch existed, only "paid" got its own UI —
        // "pending_verification" fell through to the same "Payment
        // Due" / Pay Now / ManualUpiPayment form as a genuinely unpaid
        // "pending" subscription. That meant after submitting a
        // reference once, the dashboard kept showing the identical
        // payment form with no acknowledgment anything had happened,
        // inviting another submission attempt — which then failed with
        // a confusing "No outstanding subscription payment is set up
        // for your account" error, because submit_payment_proof only
        // ever matches status="pending", not "pending_verification".
        // From the hospital's side that looked exactly like "my
        // submission isn't saving", when the first one very likely
        // did save — the UI just never told them so.
        <div style={{background:"#eff8ff",border:"1px solid #bae6fd",borderRadius:"10px",padding:"16px"}}>
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13.5px",fontWeight:700,color:"var(--wc-teal)",margin:"0 0 4px"}}>
            ⏳ Payment Submitted — Awaiting Verification
          </p>
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",color:"#374151",margin:0}}>
            We received your UPI reference{sub.payment_reference ? ` (${sub.payment_reference})` : ""} for
            ₹{parseFloat(sub.amount).toLocaleString("en-IN")} and will verify it shortly. No need to submit again —
            if this is taking longer than expected, contact support.
          </p>
        </div>
      ) : (
        <div style={{background:"#fffbeb",border:"1px solid #fde68a",borderRadius:"10px",padding:"18px"}}>
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",fontWeight:700,color:"#92400e",
            letterSpacing:"1px",textTransform:"uppercase",margin:"0 0 6px"}}>Payment Due</p>
          <p style={{fontFamily:"'Manrope',sans-serif",fontSize:"28px",fontWeight:700,color:"var(--wc-navy)",margin:"0 0 4px"}}>
            ₹{parseFloat(sub.amount).toLocaleString("en-IN")}
          </p>
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",color:"var(--wc-muted)",margin:"0 0 16px"}}>
            {sub.tier==="strategic"?"Strategic":"Growth"} Partnership — billed {sub.billing_cycle}
          </p>
          {showManualUpi ? (
            <ManualUpiPayment
              submitEndpoint="/hospital/subscription/submit-payment-proof"
              token={token}
              amount={sub.amount}
              onSubmitted={fetchSub}
            />
          ) : (
            <>
              <button onClick={handlePay} disabled={paying} className="hd-btn">
                {paying ? "Processing…" : "Pay Now →"}
              </button>
              {error && <p style={{color:"#dc2626",fontSize:"12.5px",fontFamily:"'Inter',sans-serif",marginTop:"10px"}}>⚠ {error}</p>}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function EventList({ events }) {
  if (!events || events.length === 0) return null;
  return (
    <div style={{marginTop:"8px"}}>
      {events.map(ev => (
        <p key={ev.id || `${ev.created_at}-${ev.event_type}`} style={{fontFamily:"'Inter',sans-serif",
          fontSize:"11.5px",color:"#6b7688",margin:"3px 0 0"}}>
          {ev.created_at ? new Date(ev.created_at).toLocaleString("en-IN") : ""}
          {" · "}{ev.actor_role || "system"}
          {ev.event_type === "status" || ev.event_type === "assigned" || ev.event_type === "reassigned"
            ? ` · ${ev.from_status || "—"} → ${ev.to_status || "—"}`
            : ` · ${ev.event_type || "note"}`}
          {ev.note ? ` · ${ev.note}` : ""}
        </p>
      ))}
    </div>
  );
}

function CommissionsTab({ token }) {
  const [list, setList] = useState(null);
  const [noteDraft, setNoteDraft] = useState({});
  const [busyId, setBusyId] = useState("");
  const load = async () => {
    try {
      const res = await hospitalFetch(`${API}/hospital/my-commissions`, { headers:{ Authorization:`Bearer ${token}` }});
      const json = await res.json();
      setList(json.commissions || []);
    } catch { setList([]); }
  };
  useEffect(() => { load(); }, []);

  const saveNote = async (id) => {
    if (busyId) return;
    setBusyId(id);
    try {
      const res = await hospitalFetch(`${API}/hospital/my-commissions/${id}/note`, {
        method: "PUT",
        headers: { "Content-Type":"application/json", Authorization:`Bearer ${token}` },
        body: JSON.stringify({ notes: noteDraft[id] ?? "" }),
      });
      if (res.ok) await load();
    } catch {}
    finally { setBusyId(""); }
  };

  return (
    <div className="hd-card">
      <h3 style={{fontSize:"18px",fontWeight:"700",color:"var(--wc-navy)",marginBottom:"16px"}}>Commission Ledger</h3>
      {list===null ? (
        <div style={{textAlign:"center",padding:"30px"}}>
          <div style={{width:"24px",height:"24px",border:"3px solid var(--wc-border)",borderTop:"3px solid var(--wc-green)",
            borderRadius:"50%",animation:"spin .8s linear infinite",margin:"0 auto"}}/>
        </div>
      ) : list.length===0 ? (
        <p style={{fontFamily:"'Inter',sans-serif",color:"#6b7688",fontSize:"13px"}}>No commission records yet.</p>
      ) : list.map(c => (
        <div key={c.id} style={{padding:"12px 0",borderBottom:"1px solid #f1f5f9"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",
            gap:"10px",flexWrap:"wrap"}}>
            <div>
              <p style={{fontFamily:"'Inter',sans-serif",fontWeight:"600",fontSize:"14px",color:"var(--wc-navy)",margin:0}}>
                ₹{parseFloat(c.amount_due ?? c.amount ?? 0).toLocaleString("en-IN")}
                {c.commission_rate ? <span style={{fontWeight:500,fontSize:"12px",color:"#6b7688"}}> ({c.commission_rate}%)</span> : null}
              </p>
              <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11.5px",color:"#6b7688",margin:"2px 0 0"}}>
                {new Date(c.created_at).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}
              </p>
            </div>
            <span style={{padding:"3px 10px",borderRadius:"50px",fontFamily:"'Inter',sans-serif",
              fontSize:"11px",fontWeight:"700",
              background: (c.status==="received" || c.status==="settled") ? "#dcfce7" : "#fffbeb",
              color: (c.status==="received" || c.status==="settled") ? "#15803d" : "#92400e"}}>
              {(c.status==="received" || c.status==="settled") ? `Received ₹${parseFloat(c.amount_received||0).toLocaleString("en-IN")}` : "Pending"}
            </span>
          </div>
          {c.notes && <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",color:"#374151",margin:"8px 0 0"}}>{c.notes}</p>}
          <div style={{display:"flex",gap:"8px",flexWrap:"wrap",marginTop:"8px"}}>
            <input className="hd-inp" style={{flex:1,minWidth:"180px"}}
              value={noteDraft[c.id] ?? c.notes ?? ""}
              onChange={e=>setNoteDraft(p=>({...p,[c.id]:e.target.value}))}
              placeholder="Add a commission note"/>
            <button type="button" className="hd-btn" disabled={busyId===c.id} onClick={()=>saveNote(c.id)}
              style={{padding:"9px 14px",fontSize:"13px"}}>
              {busyId===c.id ? "Saving…" : "Save Note"}
            </button>
          </div>
          <EventList events={c.events}/>
        </div>
      ))}
    </div>
  );
}

const LEAD_STATUSES = [
  ["assigned","Assigned"],
  ["contacted","Contacted"],
  ["admitted","Admitted"],
  ["declined","Declined"],
  ["closed","Closed"],
];

function LeadsTab({ token }) {
  const [list, setList] = useState(null);
  const [draft, setDraft] = useState({});
  const [busyId, setBusyId] = useState("");
  const [err, setErr] = useState("");

  const load = async () => {
    try {
      const res = await hospitalFetch(`${API}/hospital/my-leads`, { headers:{ Authorization:`Bearer ${token}` }});
      const json = await res.json();
      if (!res.ok) throw new Error(json.detail || "Couldn't load leads");
      setList(json.leads || []);
    } catch (ex) {
      setErr(ex.message || "Couldn't load leads");
      setList([]);
    }
  };
  useEffect(() => { load(); }, []);

  const saveLead = async (lead) => {
    if (busyId) return;
    setBusyId(lead.id); setErr("");
    const next = draft[lead.id] || {};
    try {
      const res = await hospitalFetch(`${API}/hospital/my-leads/${lead.id}`, {
        method: "PUT",
        headers: { "Content-Type":"application/json", Authorization:`Bearer ${token}` },
        body: JSON.stringify({
          status: next.status || lead.status,
          notes: next.notes ?? lead.notes ?? "",
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.detail || "Couldn't update lead");
      await load();
    } catch (ex) { setErr(ex.message); }
    finally { setBusyId(""); }
  };

  return (
    <div className="hd-card">
      <h3 style={{fontSize:"18px",fontWeight:"700",color:"var(--wc-navy)",marginBottom:"4px"}}>Leads & Referrals</h3>
      <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",color:"#6b7688",marginBottom:"16px"}}>
        Patient enquiries assigned to your hospital. Update admission status and keep notes with timestamps.
      </p>
      {err && <p style={{color:"#dc2626",fontSize:"13px",fontFamily:"'Inter',sans-serif",marginBottom:"10px"}}>⚠ {err}</p>}
      {list===null ? (
        <div style={{textAlign:"center",padding:"30px"}}>
          <div style={{width:"24px",height:"24px",border:"3px solid var(--wc-border)",borderTop:"3px solid var(--wc-green)",
            borderRadius:"50%",animation:"spin .8s linear infinite",margin:"0 auto"}}/>
        </div>
      ) : list.length===0 ? (
        <p style={{fontFamily:"'Inter',sans-serif",color:"#6b7688",fontSize:"13px"}}>No assigned enquiries yet.</p>
      ) : list.map(lead => {
        const current = draft[lead.id] || {};
        return (
          <div key={lead.id} style={{padding:"14px 0",borderBottom:"1px solid #f1f5f9"}}>
            <div style={{display:"flex",justifyContent:"space-between",gap:"10px",flexWrap:"wrap"}}>
              <div>
                <p style={{fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"14px",color:"var(--wc-navy)",margin:0}}>
                  {lead.patient_name}
                </p>
                <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"#6b7688",margin:"3px 0 0"}}>
                  {[lead.email, lead.mobile, lead.subject].filter(Boolean).join(" · ")}
                </p>
              </div>
              <span style={{fontFamily:"'Inter',sans-serif",fontSize:"11.5px",color:"#6b7688"}}>
                Assigned {lead.assigned_at ? new Date(lead.assigned_at).toLocaleString("en-IN") : ""}
              </span>
            </div>
            {lead.message && <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",color:"#374151",margin:"8px 0 0",lineHeight:1.6}}>{lead.message}</p>}
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(160px,100%),1fr))",gap:"10px",marginTop:"10px"}}>
              <select className="hd-inp" value={current.status || lead.status || "assigned"}
                onChange={e=>setDraft(p=>({...p,[lead.id]:{...(p[lead.id]||{}), status:e.target.value}}))}>
                {LEAD_STATUSES.map(([id,label]) => <option key={id} value={id}>{label}</option>)}
              </select>
              <input className="hd-inp" placeholder="Admission / follow-up notes"
                value={current.notes ?? lead.notes ?? ""}
                onChange={e=>setDraft(p=>({...p,[lead.id]:{...(p[lead.id]||{}), notes:e.target.value}}))}/>
            </div>
            <button type="button" className="hd-btn" disabled={busyId===lead.id} onClick={()=>saveLead(lead)}
              style={{marginTop:"10px",padding:"9px 16px",fontSize:"13px"}}>
              {busyId===lead.id ? "Saving…" : "Update Lead"}
            </button>
            <EventList events={lead.events}/>
          </div>
        );
      })}
    </div>
  );
}



/* ══ PAYMENT REQUIRED GATE ══ */
function PaymentRequired({ onGoToBilling, tier }) {
  const tierLabel = tier === "strategic" ? "Strategic Partner" : "Growth Partner";
  return (
    <div className="hd-card" style={{textAlign:"center",padding:"56px 24px",border:"2px dashed #fde68a",background:"#fffbeb"}}>
      <div style={{fontSize:"48px",marginBottom:"16px"}}>💳</div>
      <h3 style={{fontFamily:"'Manrope',sans-serif",fontSize:"24px",color:"var(--wc-navy)",marginBottom:"8px"}}>
        Complete Payment to Unlock
      </h3>
      <p style={{fontSize:"13.5px",color:"#92400e",maxWidth:"400px",margin:"0 auto 24px",lineHeight:"1.6"}}>
        Your account is on the <strong>{tierLabel}</strong> plan, but your subscription payment is pending.
        Complete payment to unlock banners, videos, and featured placement on our website.
      </p>
      <button onClick={onGoToBilling}
        style={{background:"linear-gradient(135deg,#b45309,#d97706)",color:"#fff",
          fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"14px",
          padding:"13px 28px",borderRadius:"9px",border:"none",cursor:"pointer",
          boxShadow:"0 4px 14px rgba(180,83,9,.35)"}}>
        💳 Go to Billing & Pay Now →
      </button>
    </div>
  );
}

/* ══ BANNERS TAB — Growth + Strategic ══ */
function BannersTab({ profile, token, onUpdated }) {
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState("");
  const [err, setErr] = useState(null);
  const banners = profile.banners || [];

  const upload = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true); setErr(null);
    const fd = new FormData(); fd.append("file", file);
    try {
      const res  = await hospitalFetch(`${API}/hospital/my-profile/banners`,
        { method:"POST", headers:{ Authorization:`Bearer ${token}` }, body:fd });
      const json = await res.json();
      if (!res.ok) { setErr(json.detail || "Upload failed"); return; }
      onUpdated();
    } catch { setErr("Network error"); }
    finally { setUploading(false); e.target.value = ""; }
  };

  const remove = async (url) => {
    if (removing) return;
    setRemoving(url);
    try {
      const res = await hospitalFetch(`${API}/hospital/my-profile/banners`,
        { method:"DELETE", headers:{ Authorization:`Bearer ${token}`, "Content-Type":"application/json" },
          body:JSON.stringify({ url }) });
      if (!res.ok) { const json = await res.json().catch(()=>({})); setErr(json.detail || "Remove failed"); return; }
      onUpdated();
    } catch { setErr("Remove failed"); }
    finally { setRemoving(""); }
  };

  return (
    <div className="hd-card">
      <h2 style={{fontSize:"20px",fontWeight:"700",color:"var(--wc-navy)",marginBottom:"6px"}}>🖼️ Promotional Banners</h2>
      <p style={{fontSize:"13px",color:"var(--wc-muted)",marginBottom:"16px"}}>
        Upload banner images to feature on our website — patient-facing promotions, seasonal offers, or awareness campaigns.
      </p>
      {err && <p style={{color:"#dc2626",fontSize:"13px",marginBottom:"12px"}}>❌ {err}</p>}
      <button onClick={()=>fileRef.current?.click()} disabled={uploading} className="hd-btn" style={{marginBottom:"16px"}}>
        {uploading ? "Uploading…" : "📤 Upload Banner"}
      </button>
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={upload}
        disabled={uploading} style={{display:"none"}}/>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(min(260px,100%),1fr))",gap:"12px"}}>
        {banners.length === 0 && <p style={{fontFamily:"'Inter',sans-serif",color:"#6b7688",fontSize:"13px"}}>No banners uploaded yet.</p>}
        {banners.map((b,i) => (
          <div key={i} style={{position:"relative",borderRadius:"10px",overflow:"hidden",border:"1px solid var(--wc-border)",
            height:"180px",background:"#f1f5f9",display:"flex",alignItems:"center",justifyContent:"center"}}>
            <img loading="lazy" src={b.url||b} alt={`Banner ${i+1}`} style={{maxWidth:"100%",maxHeight:"100%",width:"auto",height:"auto",display:"block"}}/>
            <button onClick={()=>remove(b.url||b)} disabled={!!removing}
              style={{position:"absolute",top:"8px",right:"8px",background:"rgba(0,0,0,.6)",color:"#fff",
                border:"none",borderRadius:"6px",padding:"4px 8px",cursor:"pointer",fontSize:"12px"}}>
              {removing===(b.url||b) ? "…" : "✕ Remove"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ══ VIDEOS TAB — Strategic only ══ */
function VideosTab({ profile, token, onUpdated }) {
  const videoRef     = useRef(null);
  const interviewRef = useRef(null);
  const [uploading, setUploading] = useState(null); // 'video' | 'interview' | null
  const [removing, setRemoving] = useState("");
  const [err, setErr] = useState(null);
  const videos     = profile.videos || [];
  const interviews = profile.doctor_interviews || [];

  const upload = async (e, type) => {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(type); setErr(null);
    const fd = new FormData(); fd.append("file", file);
    const endpoint = type === "video" ? "videos" : "interviews";
    try {
      const res  = await hospitalFetch(`${API}/hospital/my-profile/${endpoint}`,
        { method:"POST", headers:{ Authorization:`Bearer ${token}` }, body:fd });
      const json = await res.json();
      if (!res.ok) { setErr(json.detail || "Upload failed"); return; }
      onUpdated();
    } catch { setErr("Network error"); }
    finally { setUploading(null); e.target.value = ""; }
  };

  const remove = async (url, type) => {
    const endpoint = type === "video" ? "videos" : "interviews";
    if (removing) return;
    setRemoving(url);
    try {
      const res = await hospitalFetch(`${API}/hospital/my-profile/${endpoint}`,
        { method:"DELETE", headers:{ Authorization:`Bearer ${token}`, "Content-Type":"application/json" },
          body:JSON.stringify({ url }) });
      if (!res.ok) { const json = await res.json().catch(()=>({})); setErr(json.detail || "Remove failed"); return; }
      onUpdated();
    } catch { setErr("Remove failed"); }
    finally { setRemoving(""); }
  };

  const VideoCard = ({ item, type }) => {
    const [loadError, setLoadError] = useState(false);
    const url = item.url || item;
    return (
      <div style={{border:"1px solid var(--wc-border)",borderRadius:"10px",overflow:"hidden",background:"var(--wc-warm-white)"}}>
        {loadError ? (
          <div style={{width:"100%",height:"180px",background:"#000",display:"flex",flexDirection:"column",
            alignItems:"center",justifyContent:"center",gap:"8px",padding:"12px",textAlign:"center"}}>
            <span style={{color:"#fca5a5",fontSize:"12px",fontFamily:"'Inter',sans-serif"}}>⚠ Couldn't load this video in the player</span>
            <a href={url} target="_blank" rel="noopener noreferrer"
              style={{color:"var(--wc-green-pale)",fontSize:"11px",fontFamily:"'Inter',sans-serif",wordBreak:"break-all"}}>
              Open file directly →
            </a>
          </div>
        ) : (
          <video src={url} controls preload="metadata"
            style={{width:"100%",height:"180px",objectFit:"cover",background:"#000"}}
            onError={()=>setLoadError(true)}/>
        )}
        <div style={{padding:"10px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <span style={{fontSize:"12px",color:"var(--wc-muted)"}}>{item.title || "Video"}</span>
          <button onClick={()=>remove(url, type)} disabled={!!removing}
            style={{background:"#fee2e2",color:"#dc2626",border:"none",borderRadius:"6px",
              padding:"4px 10px",cursor:"pointer",fontSize:"12px",fontWeight:"600"}}>
            {removing===url ? "…" : "✕ Remove"}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div style={{display:"flex",flexDirection:"column",gap:"24px"}}>
      {err && <p style={{color:"#dc2626",fontSize:"13px"}}>❌ {err}</p>}

      {/* Promo Videos */}
      <div className="hd-card">
        <h2 style={{fontSize:"20px",fontWeight:"700",color:"var(--wc-navy)",marginBottom:"6px"}}>🎬 Promotional Videos</h2>
        <p style={{fontSize:"13px",color:"var(--wc-muted)",marginBottom:"16px"}}>
          Showcase your hospital — facilities, services, patient testimonials, awareness content.
        </p>
        <button onClick={()=>videoRef.current?.click()} disabled={!!uploading} className="hd-btn" style={{marginBottom:"16px"}}>
          {uploading==="video" ? "Uploading…" : "📤 Upload Video"}
        </button>
        <input ref={videoRef} type="file" accept="video/mp4,video/webm,video/quicktime"
          onChange={e=>upload(e,"video")} disabled={!!uploading} style={{display:"none"}}/>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(min(280px,100%),1fr))",gap:"12px"}}>
          {videos.length === 0 && <p style={{color:"#6b7688",fontSize:"13px"}}>No videos uploaded yet.</p>}
          {videos.map((v,i) => <VideoCard key={i} item={v} type="video"/>)}
        </div>
      </div>

      {/* Doctor Interviews */}
      <div className="hd-card">
        <h2 style={{fontSize:"20px",fontWeight:"700",color:"var(--wc-navy)",marginBottom:"6px"}}>🩺 Doctor Interview Videos</h2>
        <p style={{fontSize:"13px",color:"var(--wc-muted)",marginBottom:"16px"}}>
          Feature your specialist doctors — interviews, expert talks, health education videos.
        </p>
        <button onClick={()=>interviewRef.current?.click()} disabled={!!uploading} className="hd-btn" style={{marginBottom:"16px"}}>
          {uploading==="interview" ? "Uploading…" : "📤 Upload Interview"}
        </button>
        <input ref={interviewRef} type="file" accept="video/mp4,video/webm,video/quicktime"
          onChange={e=>upload(e,"interview")} disabled={!!uploading} style={{display:"none"}}/>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(min(280px,100%),1fr))",gap:"12px"}}>
          {interviews.length === 0 && <p style={{color:"#6b7688",fontSize:"13px"}}>No interview videos uploaded yet.</p>}
          {interviews.map((v,i) => <VideoCard key={i} item={v} type="interview"/>)}
        </div>
      </div>
    </div>
  );
}

/* ══ UPGRADE LOCKED CARD ══ */
function LockedFeature({ requiredTier, children }) {
  const tierLabel = { growth: "Growth Partner", strategic: "Strategic Partner" };
  return (
    <div className="hd-card" style={{textAlign:"center",padding:"48px 24px",border:"2px dashed var(--wc-border)"}}>
      <div style={{fontSize:"40px",marginBottom:"12px"}}>🔒</div>
      <h3 style={{fontFamily:"'Manrope',sans-serif",fontSize:"22px",color:"var(--wc-navy)",marginBottom:"8px"}}>
        {tierLabel[requiredTier]} Feature
      </h3>
      <p style={{fontSize:"13px",color:"var(--wc-muted)",maxWidth:"380px",margin:"0 auto 20px"}}>
        {children}
      </p>
      <a href="mailto:query@wecare4all.in?subject=Partnership Upgrade Request"
        style={{display:"inline-block",background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",color:"#fff",
          fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"13px",padding:"11px 24px",
          borderRadius:"9px",textDecoration:"none",boxShadow:"0 4px 14px rgba(91,158,50,.3)"}}>
        Contact Us to Upgrade
      </a>
    </div>
  );
}


/* ── Subscription Management Tab ─────────────────────────────── */
function UpgradePlanTab({ profile, token, onRefresh }) {
  const [view, setView]             = useState("main"); // main | upgrade | downgrade | cancel
  const [sub,  setSub]              = useState(null);
  const [loading, setLoading]       = useState(true);
  const [selectedPlan, setSelected] = useState("");
  const [message, setMessage]       = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone]             = useState("");
  const [err, setErr]               = useState("");

  const tierOrder = { basic:0, growth:1, strategic:2 };
  const currentTier = profile.tier || "basic";

  const PLAN_META = {
    growth:   { icon:"🚀", label:"Growth Partner",   color:"var(--wc-green)", bg:"var(--wc-sage)", border:"#86efac",
      features:["Priority listing","Digital campaigns","Blog & awareness","Health camps","Featured recommendations"] },
    strategic:{ icon:"⭐", label:"Strategic Partner", color:"#1d4ed8", bg:"#eff6ff", border:"#bfdbfe",
      features:["Everything in Growth","Dedicated campaigns","Video & doctor interviews","International patient exposure","All major branding","Corporate tie-ups"] },
    basic:    { icon:"🌿", label:"Basic Association", color:"var(--wc-muted)", bg:"var(--wc-warm-white)", border:"var(--wc-border)",
      features:["Hospital listed in network","Eligible for patient referrals","Merit-based inclusion"] },
  };

  useEffect(()=>{
    (async()=>{
      try {
        const res  = await hospitalFetch(`${API}/hospital/my-subscription`,{headers:{Authorization:`Bearer ${token}`}});
        const json = await res.json();
        setSub(json.subscription);
      } catch {}
      setLoading(false);
    })();
  },[]);

  const submitRequest = async (type) => {
    setSubmitting(true); setErr("");
    try {
      const body = {
        requested_tier: type==="upgrade" ? selectedPlan : type==="downgrade" ? selectedPlan : currentTier,
        message,
        hospital_name: profile.hospital_name,
        type,
      };
      const res  = await hospitalFetch(`${API}/hospital/upgrade-request`,{
        method:"POST", headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`},
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok){ setErr(json.detail||"Failed"); return; }
      setDone(type);
    } catch { setErr("Network error"); }
    finally { setSubmitting(false); }
  };

  if (loading) return <div style={{textAlign:"center",padding:"40px",color:"#6b7688"}}>Loading...</div>;

  if (done) return (
    <div style={{textAlign:"center",padding:"40px 20px",maxWidth:"480px",margin:"0 auto"}}>
      <div style={{fontSize:"48px",marginBottom:"16px"}}>
        {done==="cancel" ? "❌" : done==="downgrade" ? "⬇️" : "✅"}
      </div>
      <h3 style={{fontFamily:"'Inter',sans-serif",fontSize:"20px",fontWeight:"700",
        color:"var(--wc-navy)",margin:"0 0 10px"}}>
        {done==="cancel"   ? "Cancellation Request Sent"
        :done==="downgrade"? "Downgrade Request Sent"
        :                    "Upgrade Request Sent!"}
      </h3>
      <p style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",color:"var(--wc-muted)",margin:0}}>
        {done==="cancel"
          ? "Your cancellation request has been received. Your plan will remain active until the current billing period ends."
          :done==="downgrade"
          ? "Your downgrade request is received. The change will take effect at the start of your next billing cycle."
          : "Our team will review your request, set the pricing, and contact you within 1-2 business days."}
      </p>
    </div>
  );

  // ── MAIN VIEW ──
  if (view==="main") return (
    <div>
      {/* Current plan card */}
      <div style={{background:"#f8faff",border:"1.5px solid var(--wc-border)",borderRadius:"14px",
        padding:"20px",marginBottom:"24px"}}>
        <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",fontWeight:"700",
          color:"#6b7688",textTransform:"uppercase",letterSpacing:"1px",margin:"0 0 10px"}}>
          Current Plan
        </p>
        <div style={{display:"flex",alignItems:"center",gap:"12px",marginBottom:"12px"}}>
          <span style={{fontSize:"28px"}}>{PLAN_META[currentTier]?.icon}</span>
          <div>
            <p style={{fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"17px",
              color:PLAN_META[currentTier]?.color,margin:0}}>
              {PLAN_META[currentTier]?.label}
            </p>
            {sub?.status==="paid" && sub?.expires_at && (
              <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"var(--wc-muted)",margin:"2px 0 0"}}>
                Active until {new Date(sub.expires_at).toLocaleDateString("en-IN")}
              </p>
            )}
          </div>
          {currentTier!=="basic" && (
            <span style={{marginLeft:"auto",padding:"4px 12px",borderRadius:"50px",
              background: sub?.status==="paid"?"#dcfce7":"#fef9c3",
              color:      sub?.status==="paid"?"#15803d":"#92400e",
              fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"11px"}}>
              {sub?.status==="paid" ? "✅ Active" : "⏳ Payment Pending"}
            </span>
          )}
        </div>
        <div style={{display:"flex",flexWrap:"wrap",gap:"6px"}}>
          {PLAN_META[currentTier]?.features.map((f,i)=>(
            <span key={i} style={{background:"#fff",border:"1px solid var(--wc-border)",borderRadius:"50px",
              padding:"3px 12px",fontFamily:"'Inter',sans-serif",fontSize:"11.5px",color:"#475569"}}>
              ✓ {f}
            </span>
          ))}
        </div>
      </div>

      {/* Action buttons */}
      <div style={{display:"flex",flexDirection:"column",gap:"12px"}}>
        {/* Upgrade */}
        {(tierOrder[currentTier]||0) < 2 && (
          <button onClick={()=>{ setView("upgrade"); setSelected(currentTier==="basic"?"growth":"strategic"); }}
            style={{padding:"14px 20px",borderRadius:"12px",border:"none",cursor:"pointer",
              background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",color:"#fff",
              fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"14px",
              display:"flex",alignItems:"center",gap:"10px",
              boxShadow:"0 4px 14px rgba(91,158,50,.25)"}}>
            <span style={{fontSize:"18px"}}>⬆️</span>
            <div style={{textAlign:"left"}}>
              <p style={{margin:0,fontSize:"14px"}}>
                Upgrade to {currentTier==="basic" ? "Growth Partner 🚀" : "Strategic Partner ⭐"}
              </p>
              <p style={{margin:0,fontSize:"11px",opacity:.8}}>Unlock more features</p>
            </div>
          </button>
        )}

        {/* Downgrade (only for growth/strategic, not basic) */}
        {(tierOrder[currentTier]||0) > 0 && (
          <button onClick={()=>{ setView("downgrade"); setSelected(currentTier==="strategic"?"growth":"basic"); }}
            style={{padding:"14px 20px",borderRadius:"12px",
              border:"1.5px solid var(--wc-border)",background:"#fff",cursor:"pointer",
              fontFamily:"'Inter',sans-serif",fontWeight:"600",fontSize:"14px",
              display:"flex",alignItems:"center",gap:"10px",color:"var(--wc-muted)"}}>
            <span style={{fontSize:"18px"}}>⬇️</span>
            <div style={{textAlign:"left"}}>
              <p style={{margin:0,fontSize:"14px"}}>
                Downgrade to {currentTier==="strategic" ? "Growth Partner" : "Basic (Free)"}
              </p>
              <p style={{margin:0,fontSize:"11px",opacity:.7}}>Takes effect next billing cycle</p>
            </div>
          </button>
        )}

        {/* Cancel (only paid tiers) */}
        {currentTier!=="basic" && (
          <button onClick={()=>setView("cancel")}
            style={{padding:"14px 20px",borderRadius:"12px",
              border:"1.5px solid #fee2e2",background:"#fff",cursor:"pointer",
              fontFamily:"'Inter',sans-serif",fontWeight:"600",fontSize:"14px",
              display:"flex",alignItems:"center",gap:"10px",color:"#dc2626"}}>
            <span style={{fontSize:"18px"}}>❌</span>
            <div style={{textAlign:"left"}}>
              <p style={{margin:0,fontSize:"14px"}}>Cancel Subscription</p>
              <p style={{margin:0,fontSize:"11px",opacity:.7}}>Plan stays active until end of billing period</p>
            </div>
          </button>
        )}
      </div>
    </div>
  );

  // ── UPGRADE VIEW ──
  if (view==="upgrade") {
    const upgradablePlans = Object.entries(PLAN_META)
      .filter(([id])=>(tierOrder[id]||0) > (tierOrder[currentTier]||0))
      .map(([id,meta])=>({id,...meta}));
    return (
      <div>
        <button onClick={()=>setView("main")}
          style={{background:"none",border:"none",cursor:"pointer",
            fontFamily:"'Inter',sans-serif",fontSize:"13px",color:"var(--wc-muted)",
            marginBottom:"20px",display:"flex",alignItems:"center",gap:"6px"}}>
          ← Back
        </button>
        <h3 style={{fontFamily:"'Inter',sans-serif",fontSize:"17px",fontWeight:"700",
          color:"var(--wc-navy)",margin:"0 0 6px"}}>Choose Upgrade Plan</h3>
        <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",color:"var(--wc-muted)",
          margin:"0 0 20px"}}>
          Our team will contact you with pricing after reviewing your request.
        </p>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(200px,100%),1fr))",
          gap:"14px",marginBottom:"20px"}}>
          {upgradablePlans.map(plan=>(
            <div key={plan.id} onClick={()=>setSelected(plan.id)}
              style={{background:selectedPlan===plan.id?plan.bg:"#fff",
                border:`2px solid ${selectedPlan===plan.id?plan.color:"var(--wc-border)"}`,
                borderRadius:"14px",padding:"16px",cursor:"pointer",transition:"all .2s"}}>
              <div style={{display:"flex",alignItems:"center",gap:"8px",marginBottom:"10px"}}>
                <span style={{fontSize:"20px"}}>{plan.icon}</span>
                <p style={{fontFamily:"'Inter',sans-serif",fontWeight:"700",
                  fontSize:"14px",color:plan.color,margin:0}}>{plan.label}</p>
                {selectedPlan===plan.id&&<span style={{marginLeft:"auto",color:plan.color,fontWeight:"700"}}>✓</span>}
              </div>
              {plan.features.map((f,i)=>(
                <p key={i} style={{fontFamily:"'Inter',sans-serif",fontSize:"11.5px",
                  color:"#475569",margin:"0 0 4px",display:"flex",gap:"6px"}}>
                  <span style={{color:plan.color,flexShrink:0}}>✓</span>{f}
                </p>
              ))}
            </div>
          ))}
        </div>
        <label style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",fontWeight:"700",
          color:"#374151",display:"block",marginBottom:"6px"}} htmlFor="hospital-dashboard-message-optional">Message (optional)</label>
        <textarea id="hospital-dashboard-message-optional" value={message} onChange={e=>setMessage(e.target.value)} rows={3}
          placeholder="Any specific requirements or expected patient volume..."
          style={{width:"100%",padding:"10px 12px",borderRadius:"9px",border:"1.5px solid var(--wc-border)",
            fontFamily:"'Inter',sans-serif",fontSize:"13px",resize:"vertical",
            outline:"none",boxSizing:"border-box",marginBottom:"14px"}}/>
        {err&&<p style={{color:"#dc2626",fontSize:"13px",marginBottom:"10px"}}>❌ {err}</p>}
        <button onClick={()=>submitRequest("upgrade")} disabled={submitting||!selectedPlan}
          style={{padding:"12px 28px",borderRadius:"10px",border:"none",cursor:"pointer",
            background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",color:"#fff",
            fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"14px",
            opacity:submitting?0.7:1,boxShadow:"0 4px 14px rgba(91,158,50,.3)"}}>
          {submitting?"Sending...":"Request Upgrade →"}
        </button>
      </div>
    );
  }

  // ── DOWNGRADE VIEW ──
  if (view==="downgrade") {
    const downgradeTo = currentTier==="strategic" ? "growth" : "basic";
    const meta = PLAN_META[downgradeTo];
    return (
      <div>
        <button onClick={()=>setView("main")}
          style={{background:"none",border:"none",cursor:"pointer",
            fontFamily:"'Inter',sans-serif",fontSize:"13px",color:"var(--wc-muted)",
            marginBottom:"20px",display:"flex",alignItems:"center",gap:"6px"}}>
          ← Back
        </button>
        <div style={{background:"#fffbeb",border:"1.5px solid #fde68a",borderRadius:"14px",
          padding:"18px",marginBottom:"20px"}}>
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",fontWeight:"700",
            color:"#92400e",margin:"0 0 8px"}}>⚠️ Downgrade to {meta.label}</p>
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",color:"#78350f",margin:0,lineHeight:"1.6"}}>
            Your current plan will remain active until the end of the billing period.
            At renewal, your plan will switch to <strong>{meta.label}</strong> and
            {downgradeTo==="basic"?" no subscription fee will be charged.":" the Growth Partner fee will apply."}
          </p>
        </div>
        <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",fontWeight:"600",
          color:"#374151",marginBottom:"6px"}}>Features you will lose:</p>
        {currentTier==="strategic"&&(
          <div style={{marginBottom:"16px"}}>
            {["Video features / doctor interviews","International patient exposure",
              "Dedicated campaigns","Major branding","Corporate tie-ups"].map((f,i)=>(
              <p key={i} style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",
                color:"#dc2626",margin:"0 0 4px",display:"flex",gap:"6px"}}>
                <span>✕</span>{f}
              </p>
            ))}
          </div>
        )}
        <textarea value={message} onChange={e=>setMessage(e.target.value)} rows={2}
          placeholder="Reason for downgrade (optional)..."
          style={{width:"100%",padding:"10px 12px",borderRadius:"9px",border:"1.5px solid var(--wc-border)",
            fontFamily:"'Inter',sans-serif",fontSize:"13px",resize:"vertical",
            outline:"none",boxSizing:"border-box",marginBottom:"14px"}}/>
        {err&&<p style={{color:"#dc2626",fontSize:"13px",marginBottom:"10px"}}>❌ {err}</p>}
        <button onClick={()=>submitRequest("downgrade")} disabled={submitting}
          style={{padding:"12px 28px",borderRadius:"10px",border:"1.5px solid var(--wc-border)",
            background:"var(--wc-warm-white)",color:"#374151",cursor:"pointer",
            fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"14px"}}>
          {submitting?"Sending...":"Confirm Downgrade Request"}
        </button>
      </div>
    );
  }

  // ── CANCEL VIEW ──
  if (view==="cancel") return (
    <div>
      <button onClick={()=>setView("main")}
        style={{background:"none",border:"none",cursor:"pointer",
          fontFamily:"'Inter',sans-serif",fontSize:"13px",color:"var(--wc-muted)",
          marginBottom:"20px",display:"flex",alignItems:"center",gap:"6px"}}>
        ← Back
      </button>
      <div style={{background:"#fef2f2",border:"1.5px solid #fca5a5",borderRadius:"14px",
        padding:"18px",marginBottom:"20px"}}>
        <p style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",fontWeight:"700",
          color:"#dc2626",margin:"0 0 8px"}}>❌ Cancel Subscription</p>
        <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",color:"#7f1d1d",
          margin:0,lineHeight:"1.6"}}>
          Your plan will remain active until the end of current billing period.
          After that, your account will revert to <strong>Basic (Free)</strong> plan.
          All premium content (banners, videos) will be hidden from public listing.
        </p>
      </div>
      <textarea value={message} onChange={e=>setMessage(e.target.value)} rows={2}
        placeholder="Reason for cancellation (optional)..."
        style={{width:"100%",padding:"10px 12px",borderRadius:"9px",border:"1.5px solid var(--wc-border)",
          fontFamily:"'Inter',sans-serif",fontSize:"13px",resize:"vertical",
          outline:"none",boxSizing:"border-box",marginBottom:"14px"}}/>
      {err&&<p style={{color:"#dc2626",fontSize:"13px",marginBottom:"10px"}}>❌ {err}</p>}
      <button onClick={()=>submitRequest("cancel")} disabled={submitting}
        style={{padding:"12px 28px",borderRadius:"10px",border:"1.5px solid #fca5a5",
          background:"#fef2f2",color:"#dc2626",cursor:"pointer",
          fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"14px"}}>
        {submitting?"Sending...":"Confirm Cancellation Request"}
      </button>
    </div>
  );

  return null;
}


export default function HospitalDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const token = localStorage.getItem("wc4a_token");
  const [profile, setProfile] = useState(null);
  const [isPaid, setIsPaid]   = useState(false); // subscription paid?
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get("tab") || "profile";
  const setTab = (id) => setSearchParams({ tab: id });
  const [hasCommissions, setHasCommissions] = useState(false);

  const fetchProfile = async () => {
    try {
      const [pRes, sRes] = await Promise.all([
        hospitalFetch(`${API}/hospital/my-profile`,      { headers:{ Authorization:`Bearer ${token}` }}),
        hospitalFetch(`${API}/hospital/my-subscription`, { headers:{ Authorization:`Bearer ${token}` }}),
      ]);
      const pJson = await pRes.json();
      const sJson = await sRes.json().catch(() => ({}));
      if (!pRes.ok) { setProfile({}); setIsPaid(false); return; }
      setProfile(pJson);
      // basic tier → no payment needed (free), treat as paid for profile access
      // growth/strategic → must have paid subscription
      const tier = pJson.tier || "basic";
      if (tier === "basic") {
        setIsPaid(true); // free tier, always active
      } else {
        setIsPaid(sJson?.subscription?.status === "paid");
      }
    } catch { setProfile({}); setIsPaid(false); }
  };

  const checkCommissions = async () => {
    try {
      const res = await hospitalFetch(`${API}/hospital/my-commissions`, { headers:{ Authorization:`Bearer ${token}` }});
      const json = await res.json();
      setHasCommissions((json.commissions || []).length > 0);
    } catch { setHasCommissions(false); }
  };

  useEffect(() => { document.title = "Hospital Dashboard — We Care 4 'all'"; fetchProfile(); checkCommissions(); }, []);

  if (!profile) return (
    <div className="hd" style={{display:"flex",alignItems:"center",justifyContent:"center",minHeight:"100vh"}}>
      <style>{G}</style>
      <div style={{width:"32px",height:"32px",border:"3px solid var(--wc-border)",borderTop:"3px solid var(--wc-green)",
        borderRadius:"50%",animation:"spin .8s linear infinite"}}/>
    </div>
  );

  const tierMeta = TIER_META[profile.tier] || TIER_META.basic;

  return (
    <div className="hd">
      <style>{G}</style>
      <div className="wc-portal-header">
        <div className="hd-head" style={{maxWidth:"880px",margin:"0 auto",padding:"0 20px",
          display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:"12px"}}>
          <div style={{display:"flex",gap:"12px",alignItems:"center"}}>
            <HospitalLogo logoUrl={profile.logo_url} name={profile.hospital_name} size={48} rounded={12} />
            <div>
            <Link to="/" style={{textDecoration:"none",display:"inline-flex",alignItems:"center",gap:8,marginBottom:6}}>
              <img src="/assets/img/logo/final.webp" alt="" width="22" height="22" />
              <span style={{fontFamily:"'Manrope',sans-serif",fontWeight:700,color:"#fff",fontSize:13}}>We Care 4 'all'</span>
            </Link>
            <div style={{marginBottom:6}}><RolePill role="hospital" /></div>
            <Link to="/" style={{textDecoration:"none"}}>
              <h1 style={{fontSize:"24px",fontWeight:"700",color:"#fff",margin:0,wordBreak:"break-word"}}>{profile.hospital_name}</h1>
            </Link>
            <span style={{display:"inline-block",marginTop:"6px",padding:"3px 12px",borderRadius:"50px",
              background:"rgba(255,255,255,.12)",color:tierMeta.color==="var(--wc-muted)"?"#cbd5e1":"var(--wc-green-pale)",
              fontFamily:"'Inter',sans-serif",fontSize:"11px",fontWeight:"700"}}>
              {tierMeta.label}
            </span>
            </div>
          </div>
          <div className="hd-head-actions" style={{display:"flex",gap:"8px",flexWrap:"wrap"}}>
            <Link to="/hospital/chat" style={{padding:"9px 18px",borderRadius:"8px",
              background:"rgba(255,255,255,.12)",border:"1px solid rgba(255,255,255,.2)",color:"#fff",
              textDecoration:"none",fontFamily:"'Inter',sans-serif",fontWeight:"600",fontSize:"13px"}}>
              💬 Chat
            </Link>
            <a href="/" target="_blank" rel="noopener noreferrer" style={{padding:"9px 18px",borderRadius:"8px",
              background:"rgba(255,255,255,.12)",border:"1px solid rgba(255,255,255,.2)",color:"#fff",
              textDecoration:"none",fontFamily:"'Inter',sans-serif",fontWeight:"600",fontSize:"13px"}}>
              🏠 Home
            </a>
            <button onClick={()=>{logout();navigate("/login?staff=hospital");}} style={{padding:"9px 18px",borderRadius:"8px",
              background:"rgba(255,255,255,.12)",border:"1px solid rgba(255,255,255,.2)",color:"#fff",
              fontFamily:"'Inter',sans-serif",fontWeight:"600",fontSize:"13px",cursor:"pointer"}}>
              Logout
            </button>
          </div>
        </div>
      </div>

      <div style={{maxWidth:"880px",margin:"0 auto",padding:"24px 20px 60px"}}>
        {/* First login gate — every hospital_partners account is created
            with must_change_password=true and a temp password emailed
            by admin.py's _ensure_hospital_partner. Nothing in the UI
            ever surfaced or enforced that flag before now, so it was
            silently ignored — a newly-approved hospital landed straight
            on the full dashboard (Photos/Banners/Billing/etc.) while
            still on the temp password. Until they set their own
            password, only the Profile tab (which contains the change-
            password form) is reachable — everything else needs a real,
            hospital-chosen password first. */}
        {profile.must_change_password ? (
          <>
            <div style={{background:"#fffbeb",border:"1.5px solid #fcd34d",borderRadius:"12px",
              padding:"14px 18px",marginBottom:"20px"}}>
              <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13.5px",fontWeight:"700",
                color:"#92400e",margin:"0 0 4px"}}>🔐 Set your own password to unlock your full dashboard</p>
              <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",color:"#b45309",margin:0}}>
                You're logged in with the temporary password we emailed you. Change it below —
                Photos, Billing, and the rest of your dashboard will open up right after.
              </p>
            </div>
            <ProfileTab profile={profile} token={token} onUpdated={fetchProfile}/>
          </>
        ) : (
        <>
        <div style={{display:"flex",gap:"8px",marginBottom:"20px",flexWrap:"wrap"}}>
          {[
            ["profile","🏥 Profile"],
            ["leads","📥 Leads"],
            ["photos","📷 Photos"],
            ...(["growth","strategic"].includes(profile.tier) ? [["banners","🖼️ Banners"]] : []),
            ...(profile.tier==="strategic" ? [["videos","🎬 Videos & Interviews"]] : []),
            ["billing","💳 Billing"],
            ...(hasCommissions ? [["commissions","💰 Commissions"]] : []),
            ["upgrade", profile.tier==="strategic" ? "📋 Plan" : "⬆️ Upgrade Plan"],
          ].map(([id,label])=>(
            <Link key={id} to={`?tab=${id}`} className={`hd-tab${tab===id?" active":""}`}>{label}</Link>
          ))}
        </div>

        {tab==="profile"     && <ProfileTab profile={profile} token={token} onUpdated={fetchProfile}/>}
        {tab==="leads"       && <LeadsTab token={token}/>}
        {tab==="photos"      && <PhotosTab profile={profile} token={token} onUpdated={fetchProfile}/>}
        {tab==="banners"     && (
          !["growth","strategic"].includes(profile.tier)
            ? <LockedFeature requiredTier="growth">Upload promotional banners to feature your hospital on our website. Available from Growth Partner plan.</LockedFeature>
            : !isPaid
              ? <PaymentRequired onGoToBilling={()=>setTab("billing")} tier={profile.tier}/>
              : <BannersTab profile={profile} token={token} onUpdated={fetchProfile}/>
        )}
        {tab==="videos"      && (
          profile.tier!=="strategic"
            ? <LockedFeature requiredTier="strategic">Upload promotional videos and doctor interview videos. Available on Strategic Partner plan.</LockedFeature>
            : !isPaid
              ? <PaymentRequired onGoToBilling={()=>setTab("billing")} tier={profile.tier}/>
              : <VideosTab profile={profile} token={token} onUpdated={fetchProfile}/>
        )}
        {tab==="billing"     && <BillingTab profile={profile} token={token} onPaySuccess={()=>setIsPaid(true)}/>}
        {tab==="commissions" && <CommissionsTab token={token}/>}
        {tab==="upgrade"     && <UpgradePlanTab profile={profile} token={token}/>}
        </>
        )}
      </div>
    </div>
  );
}
