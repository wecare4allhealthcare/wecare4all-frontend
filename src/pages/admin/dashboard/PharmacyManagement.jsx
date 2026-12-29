/**
 * admin/dashboard/PharmacyManagement.jsx — admin creates the
 * pharmacy partner record(s) and staff login accounts, and gets a
 * read-only overview of every order across the system. Day-to-day
 * order fulfillment itself happens in the pharmacy's own portal
 * (pharmacy/Dashboard.jsx), not here.
 */
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { isPriceLocked, pharmacyPaymentInfo } from "../../../utils/pharmacyPayment";
import { adminFetch, API, SectionHead, DeleteButton, PartnerApplicationsQueue, PartnerPlansTab } from "./shared";

const STATUS_META = {
  pending:          { label:"Pending",          bg:"#fef9c3", color:"#854d0e" },
  confirmed:        { label:"Confirmed",         bg:"#eff8ff", color:"var(--wc-teal)" },
  preparing:        { label:"Preparing",         bg:"#faf5ff", color:"#7c3aed" },
  out_for_delivery: { label:"Out for Delivery",  bg:"#fff7ed", color:"#c2410c" },
  delivered:        { label:"Delivered",         bg:"var(--wc-sage)", color:"#15803d" },
  cancelled:        { label:"Cancelled",         bg:"#fef2f2", color:"#991b1b" },
};

// Blank "Add Pharmacy" form. pincode + specialisations are what customers search by
// (Medicines Delivery > Pharmacy search); specialisations is typed as "A, B, C".
const BLANK_PHARM = { name:"", address:"", city:"", pincode:"", phone:"", email:"", specialisations:"" };
const parseSpecs = (s) => String(s || "").split(",").map(x => x.trim()).filter(Boolean);

export default function PharmacyManagement({ token }) {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const tab = searchParams.get("subtab") || "pharmacies"; // pharmacies | staff | orders | applications | plans
  const [pharmacies, setPharmacies] = useState([]);
  const [staff,      setStaff]      = useState([]);
  const [orders,     setOrders]     = useState([]);
  const [loading,    setLoading]    = useState(true);

  const [showPharmForm, setShowPharmForm] = useState(false);
  const [pharmForm, setPharmForm] = useState(BLANK_PHARM);
  // Fixed (Aug 2026 — "email send to the wrong email id"): the pharmacy's
  // own `email` field is what every notification (new orders, payment
  // verified, etc — see pharmacy.py and partner_subscriptions.py) is
  // sent to. There was no way to fix a typo'd/placeholder email after
  // creation — "Add Pharmacy" could only ever create, and the only
  // other action on a pharmacy row was the active/inactive toggle. The
  // backend's PUT /admin/pharmacies/{id} already supported a full
  // update; editingPharmId (null = create mode, an id = editing that
  // pharmacy) is what's missing to actually expose it.
  const [editingPharmId, setEditingPharmId] = useState(null);
  const [showStaffForm, setShowStaffForm] = useState(false);
  const [staffForm, setStaffForm] = useState({ pharmacy_id:"", email:"", password:"", full_name:"", phone:"" });
  const [credentials, setCredentials] = useState(null);
  const [err, setErr] = useState(null);
  const [saving, setSaving] = useState(false);
  const [doctorCanSend, setDoctorCanSend] = useState(false);
  const [togglingSetting, setTogglingSetting] = useState(false);
  const [patientOrderingEnabled, setPatientOrderingEnabled] = useState(false);
  const [togglingPatientSetting, setTogglingPatientSetting] = useState(false);

  const [showSendPicker, setShowSendPicker] = useState(false);
  const [eligibleAppts, setEligibleAppts] = useState([]);
  const [eligibleLoading, setEligibleLoading] = useState(false);
  const [eligibleSearch, setEligibleSearch] = useState("");
  const [sendingApptId, setSendingApptId] = useState(null);

  const fetchAll = async () => {
    setLoading(true);
    // Promise.allSettled instead of Promise.all: previously a single
    // endpoint hiccup (e.g. a cold-start returning a non-JSON body) made
    // the shared catch{} wipe ALL THREE lists — pharmacies, staff, and
    // orders all going blank together even when only one request actually
    // failed. Each list is now set independently, so one bad response
    // doesn't take the other two down with it, and the error message
    // reflects only what actually failed.
    const [pRes, sRes, oRes] = await Promise.allSettled([
      adminFetch(`${API}/admin/pharmacies`,      { headers:{ Authorization:`Bearer ${token}` }}).then(r=>r.json()),
      adminFetch(`${API}/admin/pharmacy-staff`,  { headers:{ Authorization:`Bearer ${token}` }}).then(r=>r.json()),
      adminFetch(`${API}/admin/pharmacy-orders`, { headers:{ Authorization:`Bearer ${token}` }}).then(r=>r.json()),
    ]);
    adminFetch(`${API}/pharmacy-settings`, { headers:{ Authorization:`Bearer ${token}` }})
      .then(r=>r.json()).then(j=>{
        setDoctorCanSend(!!j.doctor_can_send);
        setPatientOrderingEnabled(!!j.patient_ordering_enabled);
      }).catch(()=>{});
    const failed = [];
    if (pRes.status === "fulfilled") setPharmacies(pRes.value.pharmacies || []);
    else failed.push("pharmacies");
    if (sRes.status === "fulfilled") setStaff(sRes.value.staff || []);
    else failed.push("staff logins");
    if (oRes.status === "fulfilled") setOrders(oRes.value.orders || []);
    else failed.push("orders");
    setErr(failed.length ? `Failed to load: ${failed.join(", ")}. Try refreshing.` : null);
    setLoading(false);
  };
  useEffect(() => { fetchAll(); }, []);

  const savePharmacy = async () => {
    if (!pharmForm.name.trim()) { setErr("Pharmacy name is required"); return; }
    setSaving(true); setErr(null);
    try {
      // Edit mode PUTs to the existing pharmacy's id; create mode POSTs
      // a new one — same form, same validation, just a different verb
      // and URL depending on whether editingPharmId is set.
      const url    = editingPharmId ? `${API}/admin/pharmacies/${editingPharmId}` : `${API}/admin/pharmacies`;
      const method = editingPharmId ? "PUT" : "POST";
      const res = await adminFetch(url, {
        method, headers:{ "Content-Type":"application/json", Authorization:`Bearer ${token}` },
        body: JSON.stringify({ ...pharmForm, specialisations: parseSpecs(pharmForm.specialisations) }),
      });
      const json = await res.json();
      if (!res.ok) { setErr(json.detail || "Save failed"); return; }
      setShowPharmForm(false); setEditingPharmId(null); setPharmForm(BLANK_PHARM);
      fetchAll();
    } catch { setErr("Network error"); }
    finally { setSaving(false); }
  };

  const startEditPharmacy = (p) => {
    setEditingPharmId(p.id);
    setPharmForm({ name:p.name||"", address:p.address||"", city:p.city||"", pincode:p.pincode||"", phone:p.phone||"", email:p.email||"", specialisations:(p.specialisations||[]).join(", ") });
    setErr(null);
    setShowPharmForm(true);
  };

  const togglePharmacy = async (p) => {
    await adminFetch(`${API}/admin/pharmacies/${p.id}`, {
      method:"PUT", headers:{ "Content-Type":"application/json", Authorization:`Bearer ${token}` },
      body: JSON.stringify({ ...p, is_active: !p.is_active }),
    });
    fetchAll();
  };

  const saveStaff = async () => {
    if (!staffForm.pharmacy_id) { setErr("Choose a pharmacy for this staff account"); return; }
    if (!staffForm.email.trim() || !staffForm.password.trim() || !staffForm.full_name.trim()) {
      setErr("Name, email and password are required"); return;
    }
    setSaving(true); setErr(null);
    try {
      const res = await adminFetch(`${API}/admin/pharmacy-staff`, {
        method:"POST", headers:{ "Content-Type":"application/json", Authorization:`Bearer ${token}` },
        body: JSON.stringify(staffForm),
      });
      const json = await res.json();
      if (!res.ok) { setErr(json.detail || "Save failed"); return; }
      setCredentials(json.credentials);
      setShowStaffForm(false);
      setStaffForm({ pharmacy_id:"", email:"", password:"", full_name:"", phone:"" });
      fetchAll();
    } catch { setErr("Network error"); }
    finally { setSaving(false); }
  };

  const toggleStaff = async (s) => {
    await adminFetch(`${API}/admin/pharmacy-staff/${s.id}/toggle`, { method:"PUT", headers:{ Authorization:`Bearer ${token}` }});
    fetchAll();
  };

  const toggleDoctorSend = async () => {
    const next = !doctorCanSend;
    setTogglingSetting(true);
    setDoctorCanSend(next); // optimistic
    try {
      const res = await adminFetch(`${API}/admin/pharmacy-settings`, {
        method:"PUT",
        headers:{ "Content-Type":"application/json", Authorization:`Bearer ${token}` },
        body: JSON.stringify({ doctor_can_send: next }),
      });
      if (!res.ok) setDoctorCanSend(!next); // revert on failure
    } catch { setDoctorCanSend(!next); }
    finally { setTogglingSetting(false); }
  };

  const togglePatientOrdering = async () => {
    const next = !patientOrderingEnabled;
    setTogglingPatientSetting(true);
    setPatientOrderingEnabled(next); // optimistic
    try {
      const res = await adminFetch(`${API}/admin/pharmacy-settings`, {
        method:"PUT",
        headers:{ "Content-Type":"application/json", Authorization:`Bearer ${token}` },
        body: JSON.stringify({ patient_ordering_enabled: next }),
      });
      if (!res.ok) setPatientOrderingEnabled(!next); // revert on failure
    } catch { setPatientOrderingEnabled(!next); }
    finally { setTogglingPatientSetting(false); }
  };

  const openSendPicker = () => {
    setShowSendPicker(true);
    setEligibleSearch("");
  };

  const fetchEligible = async (search) => {
    setEligibleLoading(true);
    try {
      const q   = search ? `?search=${encodeURIComponent(search)}` : "";
      const res = await adminFetch(`${API}/admin/pharmacy-eligible-appointments${q}`, { headers:{ Authorization:`Bearer ${token}` }});
      const json = await res.json();
      setEligibleAppts(json.appointments || []);
    } catch { setEligibleAppts([]); }
    finally { setEligibleLoading(false); }
  };

  const sendForAppt = async (apptId) => {
    setSendingApptId(apptId);
    try {
      const res  = await adminFetch(`${API}/pharmacy/orders`, {
        method:"POST",
        headers:{ "Content-Type":"application/json", Authorization:`Bearer ${token}` },
        body: JSON.stringify({ appointment_id: apptId }),
      });
      const json = await res.json();
      if (!res.ok) { setErr(json.detail || "Failed to send to pharmacy"); return; }
      setEligibleAppts(list => list.filter(a => a.id !== apptId));
      fetchAll(); // refresh the All Orders list in the background
    } catch { setErr("Network error"); }
    finally { setSendingApptId(null); }
  };

  useEffect(() => {
    if (!showSendPicker) return;
    const t = setTimeout(() => fetchEligible(eligibleSearch), 350);
    return () => clearTimeout(t);
  }, [eligibleSearch, showSendPicker]);

  const inp = { width:"100%", border:"1.5px solid var(--wc-border)", borderRadius:"9px", padding:"9px 12px",
    fontFamily:"'Inter',sans-serif", fontSize:"13.5px", color:"#1e293b", background:"var(--wc-warm-white)", outline:"none" };
  const lbl = { display:"block", fontFamily:"'Inter',sans-serif", fontSize:"12px", fontWeight:"600", color:"#374151", marginBottom:"5px" };

  return (
    <div>
      <SectionHead title="Pharmacy" count={tab === "pharmacies" ? pharmacies.length : tab === "staff" ? staff.length : tab === "orders" ? orders.length : undefined}/>
      <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",color:"var(--wc-muted)",marginBottom:"16px"}}>
        Not a marketplace — every order auto-assigns to the one active pharmacy below. Add a second
        pharmacy only if you plan to route orders between locations (e.g. by city) in the future.
      </p>

      {/* Doctor-send toggle — off by default; when on, a doctor can send a
          completed appointment's prescription straight to the pharmacy
          themselves (in addition to the patient always being able to).
          Admin can always send one regardless of this setting. */}
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"16px",
        background:"#fff",border:"1.5px solid var(--wc-border)",borderRadius:"12px",padding:"14px 18px",marginBottom:"18px"}}>
        <div>
          <p style={{fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"13.5px",
            color:"var(--wc-navy)",margin:"0 0 3px"}}>
            Let doctors send prescriptions to the pharmacy
          </p>
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"#6b7688",margin:0}}>
            When on, a doctor can click "Send to Pharmacy" right after saving a prescription. Admin can
            always do this regardless of this setting — patients always can too.
          </p>
        </div>
        <button onClick={toggleDoctorSend} disabled={togglingSetting}
          aria-pressed={doctorCanSend}
          aria-label="Toggle doctors sending prescriptions to the pharmacy"
          style={{flexShrink:0,width:"46px",height:"26px",borderRadius:"50px",border:"none",cursor:"pointer",
            position:"relative",background:doctorCanSend?"var(--wc-green)":"#cbd5e1",transition:"background .2s",
            opacity:togglingSetting?0.6:1}}>
          <span style={{position:"absolute",top:"3px",left:doctorCanSend?"23px":"3px",
            width:"20px",height:"20px",borderRadius:"50%",background:"#fff",
            transition:"left .2s",boxShadow:"0 1px 3px rgba(0,0,0,.3)"}}/>
        </button>
      </div>

      {/* Patient-ordering toggle — off by default. Controls whether the
          "Medicine Orders" quick action even appears on the patient
          dashboard. Turn this on once a real pharmacy partner is ready
          to receive orders; until then, patients don't see the option
          at all rather than hitting a feature with nothing behind it. */}
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"16px",
        background:"#fff",border:"1.5px solid var(--wc-border)",borderRadius:"12px",padding:"14px 18px",marginBottom:"18px"}}>
        <div>
          <p style={{fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"13.5px",
            color:"var(--wc-navy)",margin:"0 0 3px"}}>
            Show "Medicine Orders" to patients
          </p>
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"#6b7688",margin:0}}>
            When off, the "Medicine Orders" quick action is hidden from the patient dashboard entirely.
            Turn this on once a pharmacy partner is set up and ready to receive orders.
          </p>
        </div>
        <button onClick={togglePatientOrdering} disabled={togglingPatientSetting}
          aria-pressed={patientOrderingEnabled}
          aria-label="Toggle Medicine Orders visibility for patients"
          style={{flexShrink:0,width:"46px",height:"26px",borderRadius:"50px",border:"none",cursor:"pointer",
            position:"relative",background:patientOrderingEnabled?"var(--wc-green)":"#cbd5e1",transition:"background .2s",
            opacity:togglingPatientSetting?0.6:1}}>
          <span style={{position:"absolute",top:"3px",left:patientOrderingEnabled?"23px":"3px",
            width:"20px",height:"20px",borderRadius:"50%",background:"#fff",
            transition:"left .2s",boxShadow:"0 1px 3px rgba(0,0,0,.3)"}}/>
        </button>
      </div>

      <div style={{display:"flex",gap:"8px",marginBottom:"18px",borderBottom:"1px solid var(--wc-border)",
        overflowX:"auto",overflowY:"hidden",scrollbarWidth:"none"}}>
        {[["pharmacies","Pharmacies"],["staff","Staff Logins"],["orders","All Orders"],["applications","Applications"],["plans","Plans"]].map(([id,label]) => (
          <Link key={id} to={`?tab=pharmacy&subtab=${id}`}
            style={{padding:"9px 16px",border:"none",borderBottom:tab===id?"2px solid var(--wc-green)":"2px solid transparent",
              background:"none",color:tab===id?"var(--wc-green)":"var(--wc-muted)",fontFamily:"'Inter',sans-serif",
              fontWeight:"700",fontSize:"13px",cursor:"pointer",whiteSpace:"nowrap",flexShrink:0,
              textDecoration:"none",display:"inline-block"}}>{label}</Link>
        ))}
      </div>

      {err && <p style={{color:"#dc2626",fontSize:"13px",marginBottom:"12px"}}>❌ {err}</p>}

      {credentials && (
        <div style={{background:"var(--wc-sage)",border:"1px solid #86efac",borderRadius:"10px",padding:"14px 16px",marginBottom:"16px"}}>
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",fontWeight:"700",color:"#15803d",marginBottom:"6px"}}>
            Staff account created — share these credentials securely:
          </p>
          <p style={{fontFamily:"monospace",fontSize:"12.5px",color:"var(--wc-navy)",margin:0}}>
            {credentials.email} / {credentials.password}
          </p>
          <button onClick={()=>setCredentials(null)} style={{marginTop:"8px",padding:"5px 12px",
            borderRadius:"6px",border:"none",background:"#dcfce7",color:"#15803d",
            fontFamily:"'Inter',sans-serif",fontWeight:"600",fontSize:"11.5px",cursor:"pointer"}}>Dismiss</button>
        </div>
      )}

      {loading ? (
        <div style={{padding:"40px",textAlign:"center"}}>
          <div style={{width:"28px",height:"28px",border:"3px solid var(--wc-border)",
            borderTop:"3px solid var(--wc-green)",borderRadius:"50%",animation:"spin .8s linear infinite",margin:"0 auto"}}/>
        </div>
      ) : tab === "pharmacies" ? (
        <div>
          <button onClick={()=>{setEditingPharmId(null);setPharmForm(BLANK_PHARM);setShowPharmForm(true);setErr(null);}}
            style={{padding:"10px 18px",borderRadius:"9px",border:"none",cursor:"pointer",
              background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",color:"#fff",
              fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"13px",marginBottom:"16px"}}>
            + Add Pharmacy
          </button>
          {showPharmForm && (
            <div style={{background:"#fff",border:"1.5px solid var(--wc-border)",borderRadius:"12px",padding:"18px",marginBottom:"16px"}}>
              <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",fontWeight:"700",color:"var(--wc-navy)",margin:"0 0 12px"}}>
                {editingPharmId ? "Edit Pharmacy" : "Add Pharmacy"}
              </p>
              <label style={lbl} htmlFor="ph-name">Pharmacy Name *</label>
              <input id="ph-name" style={{...inp,marginBottom:"10px"}} value={pharmForm.name}
                onChange={e=>setPharmForm(f=>({...f,name:e.target.value}))}/>
              <label style={lbl} htmlFor="ph-address">Address</label>
              <input id="ph-address" style={{...inp,marginBottom:"10px"}} value={pharmForm.address}
                onChange={e=>setPharmForm(f=>({...f,address:e.target.value}))}/>
              <div className="ad-modal-grid" style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"10px",marginBottom:"10px"}}>
                <input style={inp} placeholder="City" value={pharmForm.city}
                  onChange={e=>setPharmForm(f=>({...f,city:e.target.value}))}/>
                <input style={inp} placeholder="Phone" value={pharmForm.phone}
                  onChange={e=>setPharmForm(f=>({...f,phone:e.target.value}))}/>
              </div>
              <div className="ad-modal-grid" style={{display:"grid",gridTemplateColumns:"1fr 2fr",gap:"10px",marginBottom:"10px"}}>
                <input aria-label="Pincode" style={inp} placeholder="Pincode" inputMode="numeric" maxLength={10} value={pharmForm.pincode}
                  onChange={e=>setPharmForm(f=>({...f,pincode:e.target.value.replace(/[^0-9 ]/g,"")}))}/>
                <input aria-label="Specialisations" style={inp} placeholder="Specialisations, comma separated (e.g. Generic medicines, Diabetic care)" value={pharmForm.specialisations}
                  onChange={e=>setPharmForm(f=>({...f,specialisations:e.target.value}))}/>
              </div>
              <label style={lbl} htmlFor="ph-email">Email — notifications (new orders, payment verified, etc) go here</label>
              {/* Same autofill fix as LabAndFamilyPlans.jsx's lc-email —
                  see that field's comment for the full explanation. */}
              <input id="ph-email" type="email" autoComplete="off" style={{...inp,marginBottom:"14px"}} placeholder="Email" value={pharmForm.email}
                onChange={e=>setPharmForm(f=>({...f,email:e.target.value}))}/>
              <div style={{display:"flex",gap:"10px"}}>
                <button onClick={()=>{setShowPharmForm(false);setEditingPharmId(null);}} style={{flex:1,padding:"9px",borderRadius:"8px",
                  border:"1.5px solid var(--wc-border)",background:"var(--wc-warm-white)",color:"var(--wc-muted)",
                  fontFamily:"'Inter',sans-serif",fontWeight:"600",fontSize:"13px",cursor:"pointer"}}>Cancel</button>
                <button onClick={savePharmacy} disabled={saving} style={{flex:1,padding:"9px",borderRadius:"8px",
                  border:"none",background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",color:"#fff",
                  fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"13px",cursor:"pointer"}}>
                  {saving?"Saving…":editingPharmId?"Save Changes":"Save"}
                </button>
              </div>
            </div>
          )}
          {pharmacies.length === 0 ? (
            <p style={{fontFamily:"'Inter',sans-serif",color:"#94a3b8",fontSize:"13px"}}>No pharmacies added yet.</p>
          ) : pharmacies.map(p => (
            <div key={p.id} style={{background:"#fff",border:"1.5px solid var(--wc-border)",borderRadius:"12px",
              padding:"14px 18px",marginBottom:"10px",display:"flex",justifyContent:"space-between",
              alignItems:"center",flexWrap:"wrap",gap:"10px"}}>
              <div>
                <strong style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",color:"var(--wc-navy)"}}>{p.name}</strong>
                <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"var(--wc-muted)",margin:"3px 0 0"}}>
                  {[p.address,p.city,p.pincode].filter(Boolean).join(", ")}
                </p>
                {(p.specialisations||[]).length > 0 && (
                  <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11.5px",color:"#3f7d1e",margin:"3px 0 0",fontWeight:600}}>
                    {p.specialisations.join(" · ")}
                  </p>
                )}
                {p.email && (
                  <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11.5px",color:"#94a3b8",margin:"2px 0 0"}}>
                    ✉ {p.email}
                  </p>
                )}
              </div>
              <button onClick={()=>startEditPharmacy(p)} style={{padding:"6px 14px",borderRadius:"7px",
                border:"1.5px solid var(--wc-border)",cursor:"pointer",fontSize:"11.5px",fontWeight:"700",
                fontFamily:"'Inter',sans-serif",background:"#fff",color:"var(--wc-muted)"}}>
                Edit
              </button>
              <button onClick={()=>togglePharmacy(p)} style={{padding:"6px 14px",borderRadius:"7px",
                border:"none",cursor:"pointer",fontSize:"11.5px",fontWeight:"700",fontFamily:"'Inter',sans-serif",
                background:p.is_active?"#dcfce7":"#fee2e2",color:p.is_active?"#15803d":"#991b1b"}}>
                {p.is_active?"Active":"Inactive"}
              </button>
              <DeleteButton small
                confirmText={`Permanently delete "${p.name}"? This also removes its staff logins and all pharmacy orders tied to it. This cannot be undone.`}
                onDelete={async()=>{
                  const res=await adminFetch(`${API}/admin/pharmacies/${p.id}`,{method:"DELETE",headers:{Authorization:`Bearer ${token}`}});
                  if(res.ok) fetchAll(); else alert("Couldn't delete this pharmacy.");
                }}/>
            </div>
          ))}
        </div>
      ) : tab === "staff" ? (
        <div>
          <button onClick={()=>{setShowStaffForm(true);setErr(null);}} disabled={pharmacies.length===0}
            style={{padding:"10px 18px",borderRadius:"9px",border:"none",
              cursor:pharmacies.length===0?"default":"pointer",
              background:pharmacies.length===0?"var(--wc-border)":"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",
              color:pharmacies.length===0?"#94a3b8":"#fff",
              fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"13px",marginBottom:"16px"}}>
            + Add Staff Login
          </button>
          {pharmacies.length===0 && (
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",color:"#94a3b8",marginTop:"-10px",marginBottom:"14px"}}>
              Add a pharmacy first.
            </p>
          )}
          {showStaffForm && (
            <div style={{background:"#fff",border:"1.5px solid var(--wc-border)",borderRadius:"12px",padding:"18px",marginBottom:"16px"}}>
              <label style={lbl} htmlFor="st-pharm">Pharmacy *</label>
              <select id="st-pharm" style={{...inp,marginBottom:"10px"}} value={staffForm.pharmacy_id}
                onChange={e=>setStaffForm(f=>({...f,pharmacy_id:e.target.value}))}>
                <option value="">Select pharmacy…</option>
                {pharmacies.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <label style={lbl} htmlFor="st-name">Staff Name *</label>
              <input id="st-name" style={{...inp,marginBottom:"10px"}} value={staffForm.full_name}
                onChange={e=>setStaffForm(f=>({...f,full_name:e.target.value}))}/>
              <label style={lbl} htmlFor="st-email">Email *</label>
              <input id="st-email" style={{...inp,marginBottom:"10px"}} value={staffForm.email}
                onChange={e=>setStaffForm(f=>({...f,email:e.target.value}))}/>
              <label style={lbl} htmlFor="st-password">Password *</label>
              <input id="st-password" style={{...inp,marginBottom:"14px"}} value={staffForm.password}
                onChange={e=>setStaffForm(f=>({...f,password:e.target.value}))}/>
              <div style={{display:"flex",gap:"10px"}}>
                <button onClick={()=>setShowStaffForm(false)} style={{flex:1,padding:"9px",borderRadius:"8px",
                  border:"1.5px solid var(--wc-border)",background:"var(--wc-warm-white)",color:"var(--wc-muted)",
                  fontFamily:"'Inter',sans-serif",fontWeight:"600",fontSize:"13px",cursor:"pointer"}}>Cancel</button>
                <button onClick={saveStaff} disabled={saving} style={{flex:1,padding:"9px",borderRadius:"8px",
                  border:"none",background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",color:"#fff",
                  fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"13px",cursor:"pointer"}}>
                  {saving?"Creating…":"Create Login"}
                </button>
              </div>
            </div>
          )}
          {staff.length === 0 ? (
            <p style={{fontFamily:"'Inter',sans-serif",color:"#94a3b8",fontSize:"13px"}}>No staff accounts yet.</p>
          ) : staff.map(s => (
            <div key={s.id} style={{background:"#fff",border:"1.5px solid var(--wc-border)",borderRadius:"12px",
              padding:"14px 18px",marginBottom:"10px",display:"flex",justifyContent:"space-between",
              alignItems:"center",flexWrap:"wrap",gap:"10px"}}>
              <div>
                <strong style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",color:"var(--wc-navy)"}}>{s.full_name}</strong>
                <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"var(--wc-muted)",margin:"3px 0 0"}}>{s.email}</p>
              </div>
              <button onClick={()=>toggleStaff(s)} style={{padding:"6px 14px",borderRadius:"7px",
                border:"none",cursor:"pointer",fontSize:"11.5px",fontWeight:"700",fontFamily:"'Inter',sans-serif",
                background:s.is_active?"#dcfce7":"#fee2e2",color:s.is_active?"#15803d":"#991b1b"}}>
                {s.is_active?"Active":"Inactive"}
              </button>
              <DeleteButton small
                confirmText={`Permanently delete ${s.full_name}'s staff login? This cannot be undone.`}
                onDelete={async()=>{
                  const res=await adminFetch(`${API}/admin/pharmacy-staff/${s.id}`,{method:"DELETE",headers:{Authorization:`Bearer ${token}`}});
                  if(res.ok) fetchAll(); else alert("Couldn't delete this staff account.");
                }}/>
            </div>
          ))}
        </div>
      ) : tab === "applications" ? (
        <PartnerApplicationsQueue token={token} type="pharmacy" />
      ) : tab === "plans" ? (
        <PartnerPlansTab token={token} type="pharmacy" />
      ) : (
        <div>
          <button onClick={openSendPicker} className="ad-btn" style={{marginBottom:"16px"}}>
            + Send an Order
          </button>
          {orders.length === 0 ? (
            <p style={{fontFamily:"'Inter',sans-serif",color:"#94a3b8",fontSize:"13px"}}>No orders yet.</p>
          ) : orders.map(o => {
            const meta = STATUS_META[o.status] || STATUS_META.pending;
            const pay = pharmacyPaymentInfo(o, t);
            const locked = isPriceLocked(o);
            const initiatedLabel = { patient:"Sent by patient", doctor:"Sent by doctor", admin:"Sent by admin" }[o.initiated_by_role] || "Sent by patient";
            return (
              <div key={o.id} style={{background:"#fff",border:"1.5px solid var(--wc-border)",borderRadius:"12px",
                padding:"14px 18px",marginBottom:"10px",display:"flex",justifyContent:"space-between",
                alignItems:"center",flexWrap:"wrap",gap:"10px"}}>
                <div>
                  <strong style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",color:"var(--wc-navy)"}}>
                    #{o.id.slice(-8).toUpperCase()}
                  </strong>
                  <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"var(--wc-muted)",margin:"3px 0 0"}}>
                    {o.delivery_address
                      ? `${o.delivery_address}${o.delivery_city ? `, ${o.delivery_city}` : ""} · ${o.contact_mobile || "—"}`
                      : "Delivery details not added yet"}
                  </p>
                  {o.pharmacy_name && (
                    <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"#7e22ce",fontWeight:"600",margin:"3px 0 0"}}>
                      💊 {o.pharmacy_name}
                    </p>
                  )}
                  {(Number(o.total_amount) > 0 || locked) && (
                    <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"var(--wc-navy)",margin:"5px 0 0",
                      display:"flex",gap:"6px",alignItems:"center",flexWrap:"wrap"}}>
                      <strong>₹{Number(o.total_amount || 0).toLocaleString("en-IN")}</strong>
                      <span style={{background:pay.bg,color:pay.color,fontSize:"10.5px",fontWeight:"700",
                        padding:"2px 9px",borderRadius:"50px"}}>{pay.label}</span>
                    </p>
                  )}
                  {locked && (
                    <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11.5px",color:"var(--wc-muted)",margin:"3px 0 0"}}>
                      🔒 {pay.note}
                    </p>
                  )}
                  <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",color:"#94a3b8",margin:"2px 0 0"}}>
                    {initiatedLabel}
                  </p>
                </div>
                <div style={{display:"flex",gap:"6px",flexWrap:"wrap",alignItems:"center"}}>
                  {o.needs_delivery_details && (
                    <span style={{background:"#fef9c3",color:"#854d0e",fontSize:"10.5px",fontWeight:"700",
                      padding:"3px 9px",borderRadius:"50px",fontFamily:"'Inter',sans-serif"}}>
                      Awaiting patient's address
                    </span>
                  )}
                  <span style={{background:meta.bg,color:meta.color,fontSize:"11px",fontWeight:"700",
                    padding:"3px 10px",borderRadius:"50px",fontFamily:"'Inter',sans-serif"}}>{meta.label}</span>
                  {!["cancelled","delivered"].includes(o.status) && (
                    <button onClick={async()=>{
                        if(!window.confirm(`Cancel order #${o.id.slice(-8).toUpperCase()}? This keeps the record but marks it cancelled.`)) return;
                        const res=await adminFetch(`${API}/admin/pharmacy-orders/${o.id}/cancel`,{method:"PUT",headers:{Authorization:`Bearer ${token}`}});
                        if(res.ok) fetchAll(); else alert("Couldn't cancel this order.");
                      }}
                      style={{padding:"5px 12px",borderRadius:"7px",border:"1.5px solid #fecaca",
                        background:"#fef2f2",color:"#991b1b",fontFamily:"'Inter',sans-serif",
                        fontSize:"11.5px",fontWeight:"700",cursor:"pointer"}}>
                      Cancel
                    </button>
                  )}
                  <DeleteButton small
                    confirmText={`Permanently delete order #${o.id.slice(-8).toUpperCase()}? This cannot be undone.`}
                    onDelete={async()=>{
                      const res=await adminFetch(`${API}/admin/pharmacy-orders/${o.id}`,{method:"DELETE",headers:{Authorization:`Bearer ${token}`}});
                      if(res.ok) fetchAll(); else alert("Couldn't delete this order.");
                    }}/>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showSendPicker && (
        <div style={{position:"fixed",inset:0,background:"rgba(18,59,74,.5)",zIndex:9999,
          display:"flex",alignItems:"center",justifyContent:"center",padding:"20px"}}
          onClick={e=>e.target===e.currentTarget&&setShowSendPicker(false)}>
          <div style={{background:"#fff",borderRadius:"16px",padding:"24px",width:"100%",maxWidth:"560px",
            maxHeight:"85vh",display:"flex",flexDirection:"column"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"6px"}}>
              <h3 style={{fontSize:"18px",fontWeight:"700",color:"var(--wc-navy)",margin:0}}>
                Send an Order to the Pharmacy
              </h3>
              <button onClick={()=>setShowSendPicker(false)} style={{background:"#f1f5f9",border:"none",
                width:"30px",height:"30px",borderRadius:"8px",cursor:"pointer",fontSize:"16px",flexShrink:0}}>×</button>
            </div>
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",color:"#6b7688",marginBottom:"14px"}}>
              Completed consultations with a prescription that haven't been sent yet. Delivery details
              will be flagged for the patient to fill in afterward.
            </p>
            <input value={eligibleSearch} onChange={e=>setEligibleSearch(e.target.value)}
              placeholder="Search by patient name or mobile…"
              style={{...inp,marginBottom:"14px"}}/>

            <div style={{overflowY:"auto",flex:1,minHeight:"120px"}}>
              {eligibleLoading ? (
                <div style={{textAlign:"center",padding:"24px"}}>
                  <div style={{width:"22px",height:"22px",border:"3px solid var(--wc-border)",
                    borderTop:"3px solid var(--wc-green)",borderRadius:"50%",
                    animation:"spin .8s linear infinite",margin:"0 auto"}}/>
                </div>
              ) : eligibleAppts.length === 0 ? (
                <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",color:"#94a3b8",
                  textAlign:"center",padding:"20px 0"}}>
                  Nothing to send right now.
                </p>
              ) : eligibleAppts.map(a => (
                <div key={a.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",
                  gap:"10px",padding:"10px 12px",border:"1px solid var(--wc-border)",borderRadius:"9px",marginBottom:"8px"}}>
                  <div style={{minWidth:0}}>
                    <p style={{fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"13.5px",
                      color:"var(--wc-navy)",margin:0}}>{a.patient_name || "Patient"}</p>
                    <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11.5px",color:"#6b7688",margin:"2px 0 0"}}>
                      {a.doctors?.full_name || "Doctor"} · {new Date(a.appointment_date).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}
                      {a.patient_mobile ? ` · ${a.patient_mobile}` : ""}
                    </p>
                  </div>
                  <button onClick={()=>sendForAppt(a.id)} disabled={sendingApptId===a.id}
                    style={{flexShrink:0,padding:"7px 14px",borderRadius:"7px",border:"none",cursor:"pointer",
                      background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",color:"#fff",
                      fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"12px",
                      opacity:sendingApptId===a.id?0.7:1}}>
                    {sendingApptId===a.id ? "Sending…" : "Send"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
