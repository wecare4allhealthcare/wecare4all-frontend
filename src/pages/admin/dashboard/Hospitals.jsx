import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { showToast } from "../../../components/Toast";
import { adminFetch, API, Spinner, SectionHead, DeleteButton, PaginationBar } from "./shared";
import AddHospitalModal from "./AddHospitalModal";
import EditHospitalModal from "./EditHospitalModal";
import HospitalLogo from "../../../components/HospitalLogo";

const PAGE_SIZE = 10;

// ── HOSPITAL PARTNERS ────────────────────────────────────────
export default function Hospitals({ token }) {
  const { t } = useTranslation();
  const [data,setData]=useState([]);
  const [loading,setLoading]=useState(true);
  const [expanded,setExpanded]=useState(null);
  const [commissions,setCommissions]=useState({});
  const [adding,setAdding]=useState(null);
  const [amount,setAmount]=useState("");
  const [rate,setRate]=useState("");
  const [settingPrice,setSettingPrice]=useState(null);
  const [subAmount,setSubAmount]=useState("");
  const [subCycle,setSubCycle]=useState("monthly");
  const [page,setPage]=useState(1);
  const [totalPages,setTotalPages]=useState(1);
  const [totalCount,setTotalCount]=useState(0);
  // Aug 2026 (client request — "hospitals are there but they
  // individually not added them details"): admin can now add a
  // hospital directly instead of only via the public empanelment form.
  const [showAddModal,setShowAddModal]=useState(false);
  const [editingId,setEditingId]=useState(null);
  const [busyId,setBusyId]=useState(null);

  const fetchData=async(p=page)=>{
    setLoading(true);
    try{
      const res=await adminFetch(`${API}/admin/hospitals?page=${p}&page_size=${PAGE_SIZE}`,{
        headers:{Authorization:`Bearer ${token}`}, cache:"no-store"});
      const json=await res.json();
      setData(json.hospitals||[]);
      setTotalCount(json.total||0);
      setTotalPages(Math.max(1, Math.ceil((json.total||0)/PAGE_SIZE)));
    }catch{setData([]);}
    finally{setLoading(false);}
  };
  useEffect(()=>{fetchData(1);},[]);

  const resetPassword=async(id)=>{
    if(!window.confirm(t("adminPages.hospitals.confirmResetPassword")))return;
    if(busyId) return;
    setBusyId(id);
    try{
      const res=await adminFetch(`${API}/admin/hospitals/${id}/reset-password`,
        {method:"PUT",headers:{Authorization:`Bearer ${token}`}});
      const json=await res.json();
      // Fixed (Aug 2026 — deep-audit follow-up): the previous version
      // of this line —
      //   showToast(json.message || (res.ok ? t("...newPasswordSent")
      //     : (t("...couldNotResetPassword"), "error")))
      // — has a real JS bug: `(a, b)` is a comma expression that
      // evaluates to just `b`, discarding `a`. So on failure this
      // collapsed down to showToast("error") — no type argument at
      // all (so it rendered as a neutral toast, not a red error one),
      // and the actual translated failure message was silently thrown
      // away, replaced by the literal word "error" as the toast text.
      // Even the SUCCESS path never passed a "success" type, so a
      // successful reset showed an untyped/neutral toast too. Split
      // into an explicit if/else with a proper (message, type) call
      // in both branches — json.detail added since FastAPI's own
      // HTTPException responses use that field name, not "message".
      if (res.ok) {
        showToast(json.message || t("adminPages.hospitals.newPasswordSent"), "success");
      } else {
        showToast(json.detail || json.message || t("adminPages.hospitals.couldNotResetPassword"), "error");
      }
    }catch{ showToast(t("adminPages.hospitals.couldNotResetPassword"), "error"); }
    finally{ setBusyId(null); }
  };

  const setSubscriptionPrice=async(id)=>{
    if(!subAmount||parseFloat(subAmount)<=0){showToast(t("adminPages.hospitals.enterValidAmount"), "info");return;}
    if(busyId) return;
    setBusyId(id);
    try{
      const res=await adminFetch(`${API}/admin/hospitals/${id}/subscription`,{
        method:"PUT",
        headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`},
        body:JSON.stringify({amount:parseFloat(subAmount),billing_cycle:subCycle}),
      });
      const json=await res.json();
      if(!res.ok){showToast(json.detail||t("adminPages.hospitals.couldNotSetPrice"), "error");return;}
      showToast(json.message, "info");
      setSettingPrice(null);setSubAmount("");
      fetchData(); // refresh so the new amount/status shows immediately
    }catch{}
    finally{ setBusyId(null); }
  };

  const markAsPaid=async(id)=>{
    if(!window.confirm(t("adminPages.hospitals.confirmMarkPaid"))) return;
    if(busyId) return;
    setBusyId(id);
    try{
      const res=await adminFetch(`${API}/admin/hospitals/${id}/subscription/mark-paid`,{
        method:"POST",
        headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`},
      });
      const json=await res.json();
      if(res.ok){ showToast(t("adminPages.hospitals.subscriptionMarkedPaid"),"success"); fetchData(); }
      else { showToast(json.detail||t("adminPages.hospitals.failed"),"error"); }
    }catch{ showToast(t("adminPages.hospitals.networkError"),"error"); }
    finally{ setBusyId(null); }
  };

  const addCommission=async(id)=>{
    if(!amount)return;
    if(busyId) return;
    setBusyId(id);
    try{
      await adminFetch(`${API}/admin/hospitals/${id}/commissions`,{
        method:"POST",
        headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`},
        body:JSON.stringify({amount_due:parseFloat(amount),commission_rate:rate?parseFloat(rate):null}),
      });
      setAdding(null);setAmount("");setRate("");
      if(expanded===id) fetchCommissions(id);
    }catch{}
    finally{ setBusyId(null); }
  };

  const fetchCommissions=async(id)=>{
    try{
      const res=await adminFetch(`${API}/admin/hospitals/${id}/commissions`,
        {headers:{Authorization:`Bearer ${token}`}});
      const json=await res.json();
      setCommissions(prev=>({...prev,[id]:json.commissions||[]}));
    }catch{
      setCommissions(prev=>({...prev,[id]:[]}));
    }
  };

  const toggleExpand=(id)=>{
    if(expanded===id){ setExpanded(null); return; }
    setExpanded(id);
    if(!commissions[id]) fetchCommissions(id);
  };

  const settle=async(commId,hospId)=>{
    const recv=window.prompt("Amount actually received (₹)?");
    if(!recv)return;
    if(busyId) return;
    setBusyId(commId);
    try{
      await adminFetch(`${API}/admin/commissions/${commId}/settle`,{
        method:"PUT",
        headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`},
        body:JSON.stringify({amount_received:parseFloat(recv)}),
      });
      setCommissions(prev=>{const c={...prev}; delete c[hospId]; return c;});
      if(expanded===hospId) fetchCommissions(hospId);
    }catch{}
    finally{ setBusyId(null); }
  };

  return(
    <div>
      <SectionHead title={t("adminPages.hospitals.heading")} count={totalCount}/>
      <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",color:"var(--wc-muted)",marginBottom:"14px"}}>
        {t("adminPages.hospitals.note")}
      </p>
      <button onClick={()=>setShowAddModal(true)}
        style={{padding:"10px 18px",borderRadius:"9px",border:"none",cursor:"pointer",
          background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",color:"#fff",
          fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"13px",marginBottom:"20px"}}>
        + Add Hospital
      </button>
      {showAddModal && (
        <AddHospitalModal token={token} onClose={()=>setShowAddModal(false)}
          onSaved={()=>fetchData(1)}/>
      )}
      {editingId && (
        <EditHospitalModal token={token} hospitalId={editingId} onClose={()=>setEditingId(null)}
          onSaved={()=>fetchData(page)}/>
      )}
      {loading?<Spinner/>:data.length===0?(
        <div style={{textAlign:"center",padding:"60px",color:"#6b7688",
          fontFamily:"'Inter',sans-serif"}}>
          {t("adminPages.hospitals.none")}
        </div>
      ):data.map(h=>(
        <div key={h.id} className="data-row">
          <div style={{display:"flex",justifyContent:"space-between",
            alignItems:"flex-start",flexWrap:"wrap",gap:"10px"}}>
            <div style={{display:"flex",gap:"12px",alignItems:"flex-start"}}>
              {/* Sep 2026 — admin can now confirm a logo upload took
                  effect right from the list, instead of only inside
                  the Edit modal. */}
              <HospitalLogo logoUrl={h.logo_url} name={h.hospital_name} size={40} rounded={10} />
              <div>
              <strong style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",color:"var(--wc-navy)"}}>
                {h.hospital_name}
              </strong>
              <span className="badge" style={{marginLeft:"8px",background:"#eff8ff",color:"var(--wc-teal)"}}>
                {(h.tier||"basic").toUpperCase()}
              </span>
              <div style={{display:"flex",gap:"12px",flexWrap:"wrap",marginTop:"4px"}}>
                {[h.contact_person,h.email,h.mobile,h.city].filter(Boolean).map((v,i)=>(
                  <span key={i} style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"var(--wc-muted)"}}>{v}</span>
                ))}
              </div>
              <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",color:"#6b7688",margin:"4px 0 0"}}>
                {h.last_login_at
                  ? t("adminPages.hospitals.lastLogin",{date:new Date(h.last_login_at).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})})
                  : t("adminPages.hospitals.neverLoggedIn")}
              </p>
              {/* Previously the agreed subscription amount was write-only
                  — set once via "Set Subscription Price" and never shown
                  again anywhere in this panel. */}
              {h.subscription?.amount > 0 && (
                <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"var(--wc-teal)",margin:"4px 0 0",fontWeight:600}}>
                  Current subscription: ₹{h.subscription.amount.toLocaleString("en-IN")} / {h.subscription.billing_cycle === "yearly" ? "yr" : "mo"}
                  {" · "}
                  <span style={{color: h.subscription.status === "paid" ? "#15803d" : "#b45309"}}>
                    {h.subscription.status === "paid" ? "Paid" : "Pending payment"}
                  </span>
                </p>
              )}
              </div>
            </div>
            <div className="ad-card-actions">
              <button className="btn-sm" style={{background:"#eff8ff",color:"var(--wc-teal)"}}
                onClick={()=>toggleExpand(h.id)}>
                {expanded===h.id?t("adminPages.hospitals.hideCommissions"):t("adminPages.hospitals.viewCommissions")}
              </button>
              <button className="btn-sm btn-navy" onClick={()=>setAdding(adding===h.id?null:h.id)}>
                {t("adminPages.hospitals.addCommission")}
              </button>
              {h.tier!=="basic"&&
                <button className="btn-sm" style={{background:"#eff8ff",color:"var(--wc-teal)"}}
                  onClick={()=>{
                    const opening = settingPrice!==h.id;
                    setSettingPrice(opening?h.id:null);
                    if (opening) {
                      // Pre-fill with the currently-agreed amount/cycle
                      // instead of a blank field, so admin sees what's
                      // on file rather than re-entering it from memory.
                      setSubAmount(h.subscription?.amount ? String(h.subscription.amount) : "");
                      setSubCycle(h.subscription?.billing_cycle || "monthly");
                    }
                  }}>
                  {t("adminPages.hospitals.setSubscriptionPrice")}
                </button>}
              {h.tier!=="basic"&&(() => {
                const isPaid = h.subscription?.status === "paid";
                return (
                  <button className="btn-sm" disabled={isPaid || busyId===h.id}
                    style={{background:isPaid?"#f1f5f9":"#dcfce7",
                      color:isPaid?"var(--wc-muted)":"#15803d",
                      cursor:isPaid||busyId===h.id?"default":"pointer"}}
                    onClick={()=>markAsPaid(h.id)}>
                    {isPaid ? "✓ Paid" : t("adminPages.hospitals.markAsPaid")}
                  </button>
                );
              })()}
              <button className="btn-sm" style={{background:"#eff8ff",color:"var(--wc-teal)"}}
                onClick={()=>setEditingId(h.id)}>
                Edit
              </button>
              <button className="btn-sm" disabled={busyId===h.id} style={{background:"#fffbeb",color:"#92400e"}}
                onClick={()=>resetPassword(h.id)}>
                {t("adminPages.hospitals.resetPassword")}
              </button>
              <DeleteButton small
                confirmText={`Permanently delete ${h.hospital_name||"this hospital partner"}? This also removes their commissions, subscriptions, and upgrade requests. This cannot be undone.`}
                onDelete={async()=>{
                  const res=await adminFetch(`${API}/admin/hospital-partners/${h.id}`,{method:"DELETE",headers:{Authorization:`Bearer ${token}`}});
                  if(res.ok) fetchData(); else showToast("Couldn't delete this hospital partner.","error");
                }}/>
            </div>
          </div>
          {settingPrice===h.id&&(
            <div style={{marginTop:"10px",display:"flex",gap:"8px",alignItems:"center",flexWrap:"wrap",
              background:"#eff8ff",border:"1px solid #bae6fd",borderRadius:"9px",padding:"10px"}}>
              <span style={{fontFamily:"'Inter',sans-serif",fontSize:"11.5px",color:"var(--wc-teal)",fontWeight:600}}>
                {t("adminPages.hospitals.agreedAmountLabel")}
              </span>
              <input value={subAmount} onChange={e=>setSubAmount(e.target.value)}
                placeholder={t("adminPages.hospitals.amountPlaceholder")} type="number" onWheel={e=>e.currentTarget.blur()} className="ad-inp"
                style={{width:"140px",padding:"6px 10px",fontSize:"12px"}}/>
              <select value={subCycle} onChange={e=>setSubCycle(e.target.value)}
                className="ad-inp" style={{width:"120px",padding:"6px 10px",fontSize:"12px"}}>
                <option value="monthly">{t("adminPages.hospitals.monthly")}</option>
                <option value="yearly">{t("adminPages.hospitals.yearly")}</option>
              </select>
              <button className="btn-sm btn-green" disabled={busyId===h.id} onClick={()=>setSubscriptionPrice(h.id)}>{t("adminPages.hospitals.save")}</button>
            </div>
          )}
          {adding===h.id&&(
            <div style={{marginTop:"10px",display:"flex",gap:"8px",alignItems:"center",flexWrap:"wrap"}}>
              <input value={amount} onChange={e=>setAmount(e.target.value)}
                placeholder={t("adminPages.hospitals.amountDuePlaceholder")} type="number" onWheel={e=>e.currentTarget.blur()} className="ad-inp"
                style={{width:"140px",padding:"6px 10px",fontSize:"12px"}}/>
              <input value={rate} onChange={e=>setRate(e.target.value)}
                placeholder={t("adminPages.hospitals.ratePlaceholder")} type="number" onWheel={e=>e.currentTarget.blur()} className="ad-inp"
                style={{width:"140px",padding:"6px 10px",fontSize:"12px"}}/>
              <button className="btn-sm btn-green" disabled={busyId===h.id} onClick={()=>addCommission(h.id)}>{t("adminPages.hospitals.save")}</button>
            </div>
          )}
          {expanded===h.id&&(
            <div style={{marginTop:"12px",background:"var(--wc-warm-white)",borderRadius:"10px",padding:"12px"}}>
              {!commissions[h.id]?(
                <Spinner/>
              ):commissions[h.id].length===0?(
                <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"#6b7688",margin:0}}>
                  {t("adminPages.hospitals.noCommissions")}
                </p>
              ):commissions[h.id].map(c=>(
                <div key={c.id} style={{display:"flex",justifyContent:"space-between",
                  alignItems:"center",padding:"8px 0",borderBottom:"1px solid var(--wc-border)",flexWrap:"wrap",gap:"8px"}}>
                  <div>
                    <span style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",fontWeight:"700",color:"var(--wc-navy)"}}>
                      {t("adminPages.hospitals.amountDue",{amount:c.amount_due})}
                    </span>
                    {c.commission_rate&&<span style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",
                      color:"#6b7688",marginLeft:"8px"}}>({c.commission_rate}%)</span>}
                    <span className="badge" style={{marginLeft:"8px",
                      background:c.status==="received"?"#dcfce7":"#fef9c3",
                      color:c.status==="received"?"#15803d":"#854d0e"}}>
                      {t(`adminPages.shared.status.${c.status}`, c.status)}
                    </span>
                    {c.notes && (
                      <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"#374151",margin:"4px 0 0"}}>{c.notes}</p>
                    )}
                    {(c.events||[]).map(ev=>(
                      <p key={ev.id || `${ev.created_at}-${ev.event_type}`}
                        style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",color:"#6b7688",margin:"2px 0 0"}}>
                        {ev.created_at ? new Date(ev.created_at).toLocaleString("en-IN") : ""}
                        {" · "}{ev.actor_role || "system"}
                        {ev.from_status || ev.to_status ? ` · ${ev.from_status || "—"} → ${ev.to_status || "—"}` : ` · ${ev.event_type || "note"}`}
                        {ev.note ? ` · ${ev.note}` : ""}
                      </p>
                    ))}
                  </div>
                  {c.status!=="received"&&(
                    <button className="btn-sm btn-green" disabled={busyId===c.id} onClick={()=>settle(c.id,h.id)}>{t("adminPages.hospitals.markReceived")}</button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
      <PaginationBar page={page} totalPages={totalPages} loading={loading}
        onPrev={()=>{ const p=page-1; setPage(p); fetchData(p); }}
        onNext={()=>{ const p=page+1; setPage(p); fetchData(p); }} />
    </div>
  );
}
