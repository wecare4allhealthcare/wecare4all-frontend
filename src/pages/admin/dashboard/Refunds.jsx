import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { showToast } from "../../../components/Toast";
import { adminFetch, API, Spinner, SectionHead, downloadCsv } from "./shared";


// ── REFUNDS ──────────────────────────────────────────────────
export default function Refunds({ token }) {
  const { t } = useTranslation();
  const [data,setData]=useState([]);
  const [loading,setLoading]=useState(true);
  const [processing,setProcessing]=useState(null);

  const fetchData=async()=>{
    setLoading(true);
    try{
      const res=await adminFetch(`${API}/payments/admin/refund-queue`,{headers:{Authorization:`Bearer ${token}`}});
      const json=await res.json();
      setData(json.appointments||[]);
    }catch{setData([]);}
    finally{setLoading(false);}
  };
  useEffect(()=>{fetchData();},[]);

  const processRefund=async(id,isCredit)=>{
    if(!window.confirm(isCredit
      ? t("adminPages.refunds.confirmCredit","Return this consultation credit to the patient's Family Plan?")
      : t("adminPages.refunds.confirmProcess")))return;
    setProcessing(id);
    try{
      const res=await adminFetch(`${API}/payments/admin/${id}/refund`,
        {method:"POST",headers:{Authorization:`Bearer ${token}`}});
      const json=await res.json();
      if(!res.ok){ showToast(json.detail||t("adminPages.refunds.refundFailed"), "error"); return; }
      fetchData();
    }catch{ showToast(t("adminPages.refunds.refundFailedRetry"), "error"); }
    finally{ setProcessing(null); }
  };

  return(
    <div>
      <SectionHead title={t("adminPages.refunds.heading")} count={data.length}
        action={<button onClick={()=>downloadCsv(`refunds-${new Date().toISOString().slice(0,10)}.csv`, [
          ["Patient", "Doctor", "Date", "Time", "Amount", "Status", "Refund Type"],
          ...data.map(a => [
            a.patient_name || "", a.doctors?.full_name || "", a.appointment_date || "",
            a.appointment_time || "", a.payment_amount ?? "", a.status || "",
            a.refund_type === "plan_credit" ? "Family Plan credit" : a.refund_type === "manual_upi" ? "Manual UPI refund" : "Gateway refund",
          ]),
        ])} disabled={data.length===0}
          style={{padding:"7px 14px",borderRadius:"8px",cursor:data.length===0?"not-allowed":"pointer",
            fontFamily:"'Inter',sans-serif",fontSize:"12px",fontWeight:"700",
            border:"1.5px solid var(--wc-border)",background:"#fff",color:"var(--wc-navy)"}}>
          ⬇ Export CSV
        </button>}/>
      <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",color:"var(--wc-muted)",marginBottom:"14px"}}>
        {t("adminPages.refunds.note")}
      </p>
      {loading?<Spinner/>:data.length===0?(
        <div style={{textAlign:"center",padding:"60px",color:"#6b7688",
          fontFamily:"'Inter',sans-serif"}}>{t("adminPages.refunds.none")}</div>
      ):data.map(a=>(
        <div key={a.id} className="data-row">
          <div style={{display:"flex",justifyContent:"space-between",
            alignItems:"center",flexWrap:"wrap",gap:"10px"}}>
            <div>
              <strong style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",color:"var(--wc-navy)"}}>
                {a.patient_name}
              </strong>
              <span className="badge" style={{marginLeft:"8px",
                background:a.status==="rejected"?"#fef2f2":"#f1f5f9",
                color:a.status==="rejected"?"#991b1b":"var(--wc-muted)"}}>
                {t(`adminPages.shared.status.${a.status}`, a.status)}
              </span>
              <div style={{display:"flex",gap:"14px",flexWrap:"wrap",marginTop:"4px"}}>
                <span style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"var(--wc-muted)"}}>
                  {a.appointment_date} {a.appointment_time ? `${a.appointment_time.slice(0,5)} IST` : ""}
                </span>
                <span style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"var(--wc-muted)"}}>
                  {a.doctors?.full_name||t("adminPages.shared.dash")}
                </span>
                <span style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",fontWeight:"700",color:"#b45309"}}>
                  {a.refund_type==="plan_credit"
                    ? t("adminPages.refunds.creditOwed","1 Family Plan credit to return")
                    : a.refund_type==="manual_upi"
                    ? <>₹{a.payment_amount} — refund by UPI/NEFT, then mark recorded</>
                    : <>₹{a.payment_amount} {t("adminPages.refunds.owedBack")}</>}
                </span>
              </div>
            </div>
            <button className="btn-sm btn-green" disabled={processing===a.id}
              onClick={()=>processRefund(a.id,a.refund_type==="plan_credit")}>
              {processing===a.id?t("adminPages.refunds.processing")
                :a.refund_type==="plan_credit"?t("adminPages.refunds.returnCredit","Return Credit")
                :a.refund_type==="manual_upi"?"Record UPI refund"
                :t("adminPages.refunds.processRefund")}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
