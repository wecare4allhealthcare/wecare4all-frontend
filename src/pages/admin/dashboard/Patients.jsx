import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { adminFetch, API, Spinner, SectionHead, DeleteButton, PaginationBar, downloadCsv } from "./shared";
import SendMessageModal from "./SendMessageModal";
// Reused as-is from the doctor dashboard — same "History / Health
// Profile / Documents" brief, just opened for admin instead of a
// doctor. The backend guards on all three endpoints it calls
// (appointments.py, health_profile.py, documents.py) now allow
// role=="admin" with no appointment-relationship requirement (admin
// already has full patient oversight elsewhere in this dashboard),
// so no changes were needed inside the modal itself — it works purely
// from the patient_id it's given.
import PatientBriefModal from "../../doctor/dashboard/PatientBriefModal";

const PAGE_SIZE = 20;

const calcAge = dob => {
  if (!dob) return null;
  const b = new Date(dob), n = new Date();
  let age = n.getFullYear() - b.getFullYear();
  if (n.getMonth() < b.getMonth() || (n.getMonth()===b.getMonth() && n.getDate()<b.getDate())) age--;
  return age >= 0 ? age : null;
};

function patientQuery({ page, search, filter, exportAll = false }) {
  const params = new URLSearchParams();
  if (!exportAll) {
    params.set("page", String(page));
    params.set("page_size", String(PAGE_SIZE));
  }
  if (search.trim()) params.set("search", search.trim());
  if (filter === "healthcare" || filter === "hospital") params.set("portal_type", filter);
  return params.toString();
}

function exportPatientsCsv(patients) {
  downloadCsv(`patients-${new Date().toISOString().slice(0,10)}.csv`, [
    ["Full Name", "Email", "Mobile", "Gender", "City", "State", "Portal Type", "Joined"],
    ...patients.map(p => [
      p.full_name || "", p.email || "", p.mobile || "", p.gender || "",
      p.city || "", p.state || "", p.portal_type || "healthcare",
      p.created_at ? new Date(p.created_at).toLocaleDateString("en-IN") : "",
    ]),
  ]);
}


export default function Patients({ token }) {
  const { t } = useTranslation();
  const [data,       setData]       = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [search,     setSearch]     = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [filter,     setFilter]     = useState("all"); // all | healthcare | hospital
  const [msgPatient, setMsgPatient] = useState(null);
  const [briefPatient, setBriefPatient] = useState(null); // patient row currently shown in the history modal
  const [expanded,   setExpanded]   = useState({}); // {patientId: bool}
  const [busyId,     setBusyId]     = useState(null);
  const [page,       setPage]       = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [counts,     setCounts]     = useState({ all: 0, healthcare: 0, hospital: 0 });
  const [exporting,  setExporting]  = useState(false);

  const fetchData = async (p = page, q = search, f = filter) => {
    setLoading(true);
    try{
      const res=await adminFetch(`${API}/admin/patients?${patientQuery({ page: p, search: q, filter: f })}`,
        {headers:{Authorization:`Bearer ${token}`}, cache:"no-store"});
      const json=await res.json();
      setData(json.patients||[]);
      setTotalCount(json.total||0);
      setTotalPages(Math.max(1, Math.ceil((json.total||0)/PAGE_SIZE)));
      if (json.counts) setCounts(json.counts);
    }catch{setData([]);}
    finally{setLoading(false);}
  };

  useEffect(()=>{ fetchData(1, search, filter); }, [search, filter]);

  useEffect(() => {
    const id = setTimeout(() => {
      setPage(1);
      setSearch(searchInput);
    }, 300);
    return () => clearTimeout(id);
  }, [searchInput]);

  const flagAsBusiness = async (p) => {
    if (!window.confirm(`Flag "${p.full_name||"this account"}" as a hospital/nursing home/business, not a real patient? It will move to the Flagged Accounts tab.`)) return;
    if (busyId) return;
    setBusyId(p.id);
    try {
      const res = await adminFetch(`${API}/admin/patients/${p.id}/flag-business`, {
        method: "PUT", headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) fetchData(page, search, filter);
      else alert("Couldn't flag this account.");
    } catch { alert("Couldn't flag this account."); }
    finally { setBusyId(null); }
  };
  const toggleExpand = id => setExpanded(p => ({...p, [id]: !p[id]}));

  const exportCurrent = async () => {
    setExporting(true);
    try {
      const res = await adminFetch(`${API}/admin/patients?${patientQuery({ page: 1, search, filter, exportAll: true })}`,
        { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      const json = await res.json();
      exportPatientsCsv(json.patients || []);
    } catch { alert("Couldn't export patients."); }
    finally { setExporting(false); }
  };

  return(
    <div>
      <SectionHead title={t("adminPages.patients.heading")} count={totalCount}/>
      <div style={{display:"flex",gap:"10px",flexWrap:"wrap",marginBottom:"16px",alignItems:"center"}}>
        <input value={searchInput} onChange={e=>setSearchInput(e.target.value)}
          className="ad-inp"
          style={{width:"260px",maxWidth:"100%"}}
          placeholder={t("adminPages.patients.searchPlaceholder")}/>
        <div style={{display:"flex",gap:"6px",flexWrap:"wrap"}}>
          {[["all",t("adminPages.patients.filterAll",{count:counts.all})],["healthcare",t("adminPages.patients.filterHealthcare",{count:counts.healthcare})],["hospital",t("adminPages.patients.filterHospital",{count:counts.hospital})]].map(([id,label])=>(
            <button key={id} onClick={()=>{ setFilter(id); setPage(1); }}
              style={{padding:"6px 12px",borderRadius:"8px",cursor:"pointer",
                fontFamily:"'Inter',sans-serif",fontSize:"12px",fontWeight:"600",
                border:filter===id?"1.5px solid var(--wc-green)":"1.5px solid var(--wc-border)",
                background:filter===id?"var(--wc-sage)":"#fff",
                color:filter===id?"var(--wc-green)":"var(--wc-muted)"}}>
              {label}
            </button>
          ))}
        </div>
        {/* Exports every matching patient for the current search/filter,
            not just the current page, so CSV still covers rows past 200. */}
        <button onClick={exportCurrent} disabled={exporting || totalCount===0}
          style={{padding:"7px 14px",borderRadius:"8px",cursor:exporting||totalCount===0?"not-allowed":"pointer",
            fontFamily:"'Inter',sans-serif",fontSize:"12px",fontWeight:"700",
            border:"1.5px solid var(--wc-border)",background:"#fff",color:"var(--wc-navy)"}}>
          {exporting ? "Exporting…" : "⬇ Export CSV"}
        </button>
      </div>
      {filter==="hospital" && (
        <div style={{background:"#eff6ff",border:"1px solid #bfdbfe",borderRadius:"10px",
          padding:"10px 14px",marginBottom:"14px"}}>
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",color:"#1d4ed8",margin:0}}>
            {t("adminPages.patients.hospitalNote")}
          </p>
        </div>
      )}
      {loading?<Spinner/>:data.map(p=>{
        const isHospitalIntent = p.portal_type === "hospital";
        const isOpen = !!expanded[p.id];
        return (
        <div key={p.id} className="data-row">
          <div style={{display:"flex",justifyContent:"space-between",
            alignItems:"center",flexWrap:"wrap",gap:"8px"}}>
            <div>
              <div style={{display:"flex",alignItems:"center",gap:"8px"}}>
                <strong style={{fontFamily:"'Inter',sans-serif",
                  fontSize:"14px",color:"var(--wc-navy)"}}>
                  {p.full_name||"—"}
                </strong>
                {isHospitalIntent && (
                  <span className="badge" style={{background:"#eff6ff",color:"#1d4ed8"}}>
                    {t("adminPages.patients.hospitalConsultancyBadge")}
                  </span>
                )}
              </div>
              <div style={{display:"flex",gap:"12px",flexWrap:"wrap",marginTop:"4px"}}>
                {[p.email,p.mobile,p.gender,
                  `${p.city||""}${p.state?`, ${p.state}`:""}`,
                  t("adminPages.patients.joined",{date:new Date(p.created_at).toLocaleDateString("en-IN")}),
                ].filter(Boolean).map((v,i)=>(
                  <span key={i} style={{fontFamily:"'Inter',sans-serif",
                    fontSize:"12px",color:"var(--wc-muted)"}}>{v}</span>
                ))}
              </div>
              <button onClick={()=>toggleExpand(p.id)} style={{
                marginTop:"8px",background:"none",border:"none",cursor:"pointer",
                padding:0,display:"flex",alignItems:"center",gap:"5px",
                fontFamily:"'Inter',sans-serif",fontSize:"12px",fontWeight:"700",
                color:"var(--wc-green)"}}>
                {isOpen ? t("adminPages.shared.hideDetails") : t("adminPages.shared.viewDetails")}
              </button>
            </div>
            <div className="ad-card-actions">
              <span className="badge"
                style={{background:p.is_active?"#dcfce7":"#fee2e2",
                  color:p.is_active?"#15803d":"#991b1b"}}>
                {p.is_active?t("adminPages.shared.active"):t("adminPages.shared.inactive")}
              </span>
              <button onClick={()=>setBriefPatient(p)}
                style={{padding:"6px 14px",borderRadius:"8px",
                  background:"var(--wc-sage)",border:"1.5px solid #86efac",
                  color:"var(--wc-green)",fontFamily:"'Inter',sans-serif",
                  fontSize:"12px",fontWeight:"600",cursor:"pointer",whiteSpace:"nowrap"}}>
                📋 Full History
              </button>
              <button onClick={()=>setMsgPatient(p)}
                style={{padding:"6px 14px",borderRadius:"8px",
                  background:"#eff8ff",border:"1.5px solid #93c5fd",
                  color:"var(--wc-teal)",fontFamily:"'Inter',sans-serif",
                  fontSize:"12px",fontWeight:"600",cursor:"pointer",whiteSpace:"nowrap"}}>
                {t("adminPages.patients.message")}
              </button>
              <button onClick={()=>flagAsBusiness(p)} disabled={busyId===p.id}
                title="This is actually a hospital, nursing home, or other business — not a patient"
                style={{padding:"6px 14px",borderRadius:"8px",
                  background:"#fffbeb",border:"1.5px solid #fcd34d",
                  color:"#92400e",fontFamily:"'Inter',sans-serif",
                  fontSize:"12px",fontWeight:"600",cursor:busyId===p.id?"wait":"pointer",whiteSpace:"nowrap",
                  opacity:busyId===p.id?0.6:1}}>
                🚩 Flag as Hospital/Business
              </button>
              <DeleteButton small
                confirmText={`Permanently delete ${p.full_name||"this patient"}? This also removes their appointments, documents, health profile, and pharmacy orders. This cannot be undone.`}
                onDelete={async()=>{
                  const res=await adminFetch(`${API}/admin/patients/${p.id}`,{method:"DELETE",headers:{Authorization:`Bearer ${token}`}});
                  if(res.ok){ fetchData(page, search, filter); return; }
                  let msg="Couldn't delete this patient.";
                  try{ const j=await res.json(); if(j?.detail) msg=j.detail; }catch{}
                  alert(msg);
                }}/>
            </div>
          </div>
          {isOpen && (
            <div style={{marginTop:"10px",background:"var(--wc-warm-white)",
              border:"1px solid var(--wc-border)",borderRadius:"10px",padding:"14px 16px",
              display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(min(180px,100%),1fr))",
              gap:"10px 20px"}}>
              {[
                [t("adminPages.patients.detail.fullName"), p.full_name || t("adminPages.shared.dash")],
                [t("adminPages.patients.detail.designation"), p.designation || t("adminPages.patients.detail.designationFallback")],
                [t("adminPages.patients.detail.email"), p.email || t("adminPages.shared.dash")],
                [t("adminPages.patients.detail.mobile"), p.mobile ? `${p.country_code||"+91"} ${p.mobile}` : t("adminPages.shared.dash")],
                [t("adminPages.patients.detail.gender"), p.gender || t("adminPages.shared.dash")],
                [t("adminPages.patients.detail.dob"), p.date_of_birth ? new Date(p.date_of_birth).toLocaleDateString("en-IN") : t("adminPages.shared.dash")],
                [t("adminPages.patients.detail.bloodGroup"), p.blood_group || t("adminPages.shared.dash")],
                [t("adminPages.patients.detail.address"), p.address || t("adminPages.shared.dash")],
                [t("adminPages.patients.detail.city"), p.city || t("adminPages.shared.dash")],
                [t("adminPages.patients.detail.state"), p.state || t("adminPages.shared.dash")],
                [t("adminPages.patients.detail.country"), p.country || t("adminPages.shared.dash")],
                [t("adminPages.patients.detail.pincode"), p.pincode || t("adminPages.shared.dash")],
                [t("adminPages.patients.detail.emergencyContact"), p.emergency_contact || t("adminPages.shared.dash")],
                [t("adminPages.patients.detail.preferredLanguage"), p.language_preference==="ta"?t("adminPages.patients.detail.langTamil"):p.language_preference==="hi"?t("adminPages.patients.detail.langHindi"):p.language_preference==="en"?t("adminPages.patients.detail.langEnglish"):(p.language_preference||t("adminPages.shared.dash"))],
                [t("adminPages.patients.detail.accountType"), isHospitalIntent ? t("adminPages.patients.detail.accountTypeHospital") : t("adminPages.patients.detail.accountTypeHealthcare")],
                [t("adminPages.patients.detail.joinedOn"), p.created_at ? new Date(p.created_at).toLocaleString("en-IN") : t("adminPages.shared.dash")],
              ].map(([label,val])=>(
                <div key={label}>
                  <p style={{fontFamily:"'Inter',sans-serif",fontSize:"10.5px",
                    fontWeight:"700",color:"#6b7688",textTransform:"uppercase",
                    letterSpacing:".4px",margin:"0 0 2px"}}>{label}</p>
                  <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",
                    color:"#1e293b",margin:0,wordBreak:"break-word"}}>{val}</p>
                </div>
              ))}
            </div>
          )}
        </div>
        );
      })}
      <PaginationBar page={page} totalPages={totalPages} loading={loading}
        onPrev={()=>{ const p=page-1; setPage(p); fetchData(p, search, filter); }}
        onNext={()=>{ const p=page+1; setPage(p); fetchData(p, search, filter); }} />
      {msgPatient&&(
        <SendMessageModal
          patient={msgPatient}
          token={token}
          onClose={()=>setMsgPatient(null)}
        />
      )}
      {briefPatient&&(
        <PatientBriefModal
          appt={{
            patient_id:     briefPatient.id,
            patient_name:   briefPatient.full_name,
            patient_age:    calcAge(briefPatient.date_of_birth),
            patient_gender: briefPatient.gender,
          }}
          token={token}
          onClose={()=>setBriefPatient(null)}
        />
      )}
    </div>
  );
}
