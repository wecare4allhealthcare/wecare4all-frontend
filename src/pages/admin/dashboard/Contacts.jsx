import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { adminFetch, API, Badge, Spinner, SectionHead, DeleteButton, downloadCsv } from "./shared";

// These two subjects come in as an exact, fixed string from their
// dedicated pages (ResidentialHealthCare.jsx = Community Health Centre, CorporateWellness.jsx).
// Everything else lands here from the general Contact.jsx form, which
// has its own free-text subject dropdown (Support, Partnership, etc.)
// — those all get grouped under "General" rather than listed
// individually, since Contact.jsx's subject list can grow/change
// independently of this admin page.
const FIXED_SUBJECTS = ["Community Health Centre", "Corporate Wellness"];
// Older enquiries were filed under the service's previous name; show them under the new one.
const renameSubject = (c) => (c.subject === "Residential Health Care" ? { ...c, subject: "Community Health Centre" } : c);

// ── CONTACTS ─────────────────────────────────────────────────
export default function Contacts({ token }) {
  const { t } = useTranslation();
  const [data,setData]=useState([]);
  const [hospitals,setHospitals]=useState([]);
  const [assignTo,setAssignTo]=useState({});
  const [loading,setLoading]=useState(true);
  const [tab,setTab]=useState("all"); // all | general | Community Health Centre | Corporate Wellness
  useEffect(()=>{
    (async()=>{
      setLoading(true);
      try{
        const [res, hospRes] = await Promise.all([
          adminFetch(`${API}/admin/contacts`, {headers:{Authorization:`Bearer ${token}`}}),
          adminFetch(`${API}/admin/hospitals?page=1&page_size=100`, {headers:{Authorization:`Bearer ${token}`}}),
        ]);
        const json=await res.json();
        const hospJson=await hospRes.json().catch(()=>({}));
        setData((json.contacts||[]).map(renameSubject));
        setHospitals(hospJson.hospitals||[]);
      }catch{setData([]);}
      finally{setLoading(false);}
    })();
  },[]);
  const [busyId,setBusyId]=useState(null);
  const markRead=async(id)=>{
    if(busyId) return;
    setBusyId(id);
    try{
      await adminFetch(`${API}/admin/contacts/${id}/read`,
        {method:"PUT",headers:{Authorization:`Bearer ${token}`}});
      setData(p=>p.map(c=>c.id===id?{...c,status:"read"}:c));
    }catch{}
    finally{setBusyId(null);}
  };
  const assignHospital=async(id)=>{
    const hospitalId = assignTo[id];
    if(!hospitalId || busyId) return;
    setBusyId(id);
    try{
      const res=await adminFetch(`${API}/admin/contacts/${id}/assign-hospital`,{
        method:"PUT",
        headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`},
        body:JSON.stringify({hospital_id:hospitalId}),
      });
      const json=await res.json().catch(()=>({}));
      if(!res.ok){ alert(json.detail||"Couldn't assign this enquiry."); return; }
      setData(p=>p.map(c=>c.id===id?{...c,status:"read",assigned_hospital_id:hospitalId,assigned_hospital_name:json.hospital_name}:c));
    }catch{ alert("Couldn't assign this enquiry."); }
    finally{setBusyId(null);}
  };
  const filtered = data.filter(c => {
    if (tab === "all") return true;
    if (tab === "general") return !FIXED_SUBJECTS.includes(c.subject);
    return c.subject === tab;
  });
  const TABS = [
    { id:"all",     label:"All",                      count: data.length },
    { id:"general", label:"General Enquiry",           count: data.filter(c=>!FIXED_SUBJECTS.includes(c.subject)).length },
    { id:"Community Health Centre", label:"Community Health Centre", count: data.filter(c=>c.subject==="Community Health Centre").length },
    { id:"Corporate Wellness",      label:"Corporate Wellness",      count: data.filter(c=>c.subject==="Corporate Wellness").length },
  ];
  return(
    <div>
      <SectionHead title={t("adminPages.contacts.heading")} count={data.length}
        action={<button onClick={()=>downloadCsv(`contacts-${tab}-${new Date().toISOString().slice(0,10)}.csv`, [
          ["Name", "Email", "Mobile", "Subject", "Status", "Message", "Received"],
          ...filtered.map(c => [
            c.full_name || "", c.email || "", c.mobile || "", c.subject || "",
            c.status || "", c.message || "",
            c.created_at ? new Date(c.created_at).toLocaleString("en-IN") : "",
          ]),
        ])} disabled={filtered.length===0}
          style={{padding:"7px 14px",borderRadius:"8px",cursor:filtered.length===0?"not-allowed":"pointer",
            fontFamily:"'Inter',sans-serif",fontSize:"12px",fontWeight:"700",
            border:"1.5px solid var(--wc-border)",background:"#fff",color:"var(--wc-navy)"}}>
          ⬇ Export CSV
        </button>}/>
      <div style={{display:"flex",gap:"8px",flexWrap:"wrap",marginBottom:"16px"}}>
        {TABS.map(tb=>(
          <button key={tb.id} onClick={()=>setTab(tb.id)}
            style={{padding:"7px 14px",borderRadius:"8px",cursor:"pointer",
              border: tab===tb.id ? "1.5px solid var(--wc-green)" : "1.5px solid var(--wc-border)",
              background: tab===tb.id ? "var(--wc-sage)" : "#fff",
              color: tab===tb.id ? "var(--wc-green)" : "var(--wc-muted)",
              fontFamily:"'Inter',sans-serif",fontWeight:"600",fontSize:"12.5px"}}>
            {tb.label} ({tb.count})
          </button>
        ))}
      </div>
      {loading?<Spinner/>:filtered.length===0?(
        <div style={{textAlign:"center",padding:"60px",color:"#6b7688",
          fontFamily:"'Inter',sans-serif"}}>{t("adminPages.contacts.none")}</div>
      ):filtered.map(c=>(
        <div key={c.id} className="data-row"
          style={{borderLeft:`3px solid ${c.status==="new"?"var(--wc-teal)":"var(--wc-border)"}`}}>
          <div style={{display:"flex",justifyContent:"space-between",
            alignItems:"flex-start",flexWrap:"wrap",gap:"8px"}}>
            <div style={{flex:1}}>
              <div style={{display:"flex",alignItems:"center",gap:"8px",
                marginBottom:"5px",flexWrap:"wrap"}}>
                <strong style={{fontFamily:"'Inter',sans-serif",
                  fontSize:"14px",color:"var(--wc-navy)"}}>{c.full_name}</strong>
                <Badge status={c.status||"new"}/>
                <span style={{fontFamily:"'Inter',sans-serif",
                  fontSize:"12px",color:"#6b7688"}}>
                  {new Date(c.created_at).toLocaleDateString("en-IN")}
                </span>
              </div>
              <div style={{display:"flex",gap:"12px",flexWrap:"wrap",marginBottom:"6px"}}>
                {[c.email,c.mobile,c.subject].filter(Boolean).map((v,i)=>(
                  <span key={i} style={{fontFamily:"'Inter',sans-serif",
                    fontSize:"12px",color:"var(--wc-muted)"}}>{v}</span>
                ))}
              </div>
              <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",
                color:"#374151",margin:0,lineHeight:"1.6"}}>{c.message}</p>
              {c.assigned_hospital_id && (
                <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"var(--wc-teal)",margin:"6px 0 0"}}>
                  Assigned to {c.assigned_hospital_name || hospitals.find(h=>h.id===c.assigned_hospital_id)?.hospital_name || "hospital"}
                  {c.assigned_at ? ` · ${new Date(c.assigned_at).toLocaleString("en-IN")}` : ""}
                </p>
              )}
              <div style={{display:"flex",gap:"8px",flexWrap:"wrap",marginTop:"8px"}}>
                <select value={assignTo[c.id] || c.assigned_hospital_id || ""}
                  onChange={e=>setAssignTo(p=>({...p,[c.id]:e.target.value}))}
                  className="ad-inp" style={{minWidth:"180px",padding:"6px 10px",fontSize:"12px"}}>
                  <option value="">Assign to hospital…</option>
                  {hospitals.filter(h=>h.is_active!==false).map(h=>(
                    <option key={h.id} value={h.id}>{h.hospital_name}</option>
                  ))}
                </select>
                <button className="btn-sm btn-green" disabled={busyId===c.id || !(assignTo[c.id] || c.assigned_hospital_id)}
                  onClick={()=>assignHospital(c.id)}>
                  {c.assigned_hospital_id ? "Reassign" : "Assign"}
                </button>
              </div>
            </div>
            {c.status==="new"&&(
              <button className="btn-sm btn-outline" disabled={busyId===c.id}
                onClick={()=>markRead(c.id)} style={{flexShrink:0}}>
                {t("adminPages.contacts.markRead")}
              </button>
            )}
            <DeleteButton small
              confirmText={`Permanently delete this contact submission from ${c.full_name}? This cannot be undone.`}
              onDelete={async()=>{
                const res=await adminFetch(`${API}/admin/contacts/${c.id}`,{method:"DELETE",headers:{Authorization:`Bearer ${token}`}});
                if(res.ok) setData(p=>p.filter(x=>x.id!==c.id)); else alert("Couldn't delete this submission.");
              }}/>
          </div>
        </div>
      ))}
    </div>
  );
}
