import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { adminFetch, API, Spinner, SectionHead, DeleteButton, downloadCsv } from "./shared";


// ── DOCTOR PAYOUTS ───────────────────────────────────────────
export default function Payouts({ token }) {
  const { t } = useTranslation();
  const [data,setData]=useState([]);
  const [loading,setLoading]=useState(true);
  const [filter,setFilter]=useState("pending");
  const [settling,setSettling]=useState(null);
  const [ref,setRef]=useState("");
  const [saving,setSaving]=useState(false);

  const fetchData=async(f=filter)=>{
    setLoading(true);
    try{
      const res=await adminFetch(`${API}/admin/payouts?status=${f}`,
        {headers:{Authorization:`Bearer ${token}`}});
      const json=await res.json();
      setData(json.payouts||[]);
    }catch{setData([]);}
    finally{setLoading(false);}
  };
  useEffect(()=>{fetchData();},[]);

  const settle=async(id)=>{
    if(saving) return;
    setSaving(true);
    try{
      const res=await adminFetch(`${API}/admin/payouts/${id}/settle`,{
        method:"PUT",
        headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`},
        body:JSON.stringify({payout_reference:ref,payout_method:"bank_transfer"}),
      });
      if(!res.ok){
        const json=await res.json().catch(()=>({}));
        alert(json.detail||"Couldn't mark this payout as paid.");
        return;
      }
      setSettling(null); setRef("");
      fetchData();
    }catch{}
    finally{setSaving(false);}
  };

  const totalPending = data.filter(p=>p.status==="pending")
    .reduce((s,p)=>s+(p.payout_amount||0),0);

  return(
    <div>
      <SectionHead title={t("adminPages.payouts.heading")} count={data.length}
        action={<button onClick={()=>downloadCsv(`payouts-${filter}-${new Date().toISOString().slice(0,10)}.csv`, [
          ["Doctor", "Doctor Email", "Patient", "Appointment Date", "Gross", "Platform Fee", "Payout", "Status", "Reference"],
          ...data.map(p => [
            p.doctors?.full_name || "", p.doctors?.email || "", p.appointments?.patient_name || "",
            p.appointments?.appointment_date || "", p.gross_amount ?? "", p.platform_fee ?? "",
            p.payout_amount ?? "", p.status || "", p.payout_reference || "",
          ]),
        ])} disabled={data.length===0}
          style={{padding:"7px 14px",borderRadius:"8px",cursor:data.length===0?"not-allowed":"pointer",
            fontFamily:"'Inter',sans-serif",fontSize:"12px",fontWeight:"700",
            border:"1.5px solid var(--wc-border)",background:"#fff",color:"var(--wc-navy)"}}>
          ⬇ Export CSV
        </button>}/>
      <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",
        color:"var(--wc-muted)",marginBottom:"14px",lineHeight:"1.6"}}>
        {t("adminPages.payouts.note")}
      </p>
      {filter==="pending" && totalPending>0 && (
        <div style={{background:"#fef9c3",border:"1px solid #fde68a",
          borderRadius:"10px",padding:"12px 16px",marginBottom:"14px"}}>
          <strong style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",color:"#854d0e"}}>
            ₹{totalPending.toLocaleString("en-IN")} {t("adminPages.payouts.pendingAcross",{count:data.filter(p=>p.status==="pending").length})}
          </strong>
        </div>
      )}
      <div className="filter-bar">
        {["pending","paid"].map(f=>(
          <button key={f} onClick={()=>{setFilter(f);fetchData(f);}}
            className={`fchip${filter===f?" on":""}`}>{t(`adminPages.shared.status.${f}`,f)}</button>
        ))}
      </div>
      {loading?<Spinner/>:data.length===0?(
        <div style={{textAlign:"center",padding:"60px",color:"#6b7688",
          fontFamily:"'Inter',sans-serif"}}>{t("adminPages.payouts.none",{filter:t(`adminPages.shared.status.${filter}`,filter)})}</div>
      ):data.map(p=>(
        <div key={p.id} className="data-row">
          <div style={{display:"flex",justifyContent:"space-between",
            alignItems:"flex-start",flexWrap:"wrap",gap:"10px"}}>
            <div>
              <strong style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",color:"var(--wc-navy)"}}>
                {p.doctors?.full_name || "—"}
              </strong>
              <div style={{display:"flex",gap:"14px",flexWrap:"wrap",marginTop:"4px"}}>
                <span style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"var(--wc-muted)"}}>
                  {t("adminPages.payouts.patientPrefix")} {p.appointments?.patient_name||t("adminPages.shared.dash")} · {p.appointments?.appointment_date||""}
                </span>
              </div>
              <div style={{display:"flex",gap:"16px",flexWrap:"wrap",marginTop:"6px"}}>
                <span style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"#6b7688"}}>
                  {t("adminPages.payouts.gross")} ₹{p.gross_amount}
                </span>
                <span style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"#6b7688"}}>
                  {t("adminPages.payouts.platformFee")} ₹{p.platform_fee}
                </span>
                <span style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",fontWeight:"700",color:"var(--wc-green)"}}>
                  {t("adminPages.payouts.payout")} ₹{p.payout_amount}
                </span>
              </div>
              {p.status==="paid" && p.payout_reference && (
                <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",
                  color:"#6b7688",margin:"4px 0 0"}}>{t("adminPages.payouts.ref")} {p.payout_reference}</p>
              )}
            </div>
            <div>
              {p.status==="pending" ? (
                settling===p.id ? (
                  <div style={{display:"flex",gap:"6px"}}>
                    <input value={ref} onChange={e=>setRef(e.target.value)}
                      placeholder={t("adminPages.payouts.utrPlaceholder")} className="ad-inp"
                      style={{width:"140px",padding:"6px 10px",fontSize:"12px"}}/>
                    <button className="btn-sm btn-green" disabled={saving} onClick={()=>settle(p.id)}>{saving?"Saving…":t("adminPages.payouts.confirm")}</button>
                    <button className="btn-sm" onClick={()=>setSettling(null)}
                      style={{background:"#f1f5f9",color:"var(--wc-muted)"}}>{t("adminPages.payouts.cancel")}</button>
                  </div>
                ) : (
                  <button className="btn-sm btn-green" onClick={()=>setSettling(p.id)}>
                    {t("adminPages.payouts.markPaid")}
                  </button>
                )
              ) : (
                <span className="badge" style={{background:"#dcfce7",color:"#15803d"}}>{t("adminPages.payouts.paidBadge")}</span>
              )}
              <div style={{marginTop:"8px"}}>
                <DeleteButton small
                  confirmText={`Permanently delete this payout record for ${p.doctors?.full_name||"this doctor"}? This cannot be undone.`}
                  onDelete={async()=>{
                    const res=await adminFetch(`${API}/admin/doctor-payouts/${p.id}`,{method:"DELETE",headers:{Authorization:`Bearer ${token}`}});
                    if(res.ok) fetchData(); else alert("Couldn't delete this payout record.");
                  }}/>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
