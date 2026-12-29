import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { adminFetch, API, Spinner, SectionHead } from "./shared";


// ── REVIEWS ──────────────────────────────────────────────────
export default function Reviews({ token }) {
  const { t } = useTranslation();
  const [data,setData]=useState([]);
  const [loading,setLoading]=useState(true);
  const [busyId,setBusyId]=useState(null);

  const fetchData=async()=>{
    setLoading(true);
    try{
      const res=await adminFetch(`${API}/admin/reviews`,{headers:{Authorization:`Bearer ${token}`}});
      const json=await res.json();
      setData(json.reviews||[]);
    }catch{setData([]);}
    finally{setLoading(false);}
  };
  useEffect(()=>{fetchData();},[]);

  const toggleHidden=async(id)=>{
    if(busyId) return;
    setBusyId(id);
    try{
      await adminFetch(`${API}/admin/reviews/${id}/toggle-hidden`,
        {method:"PUT",headers:{Authorization:`Bearer ${token}`}});
      fetchData();
    }catch{}
    finally{setBusyId(null);}
  };

  return(
    <div>
      <SectionHead title={t("adminPages.reviews.heading")} count={data.length}/>
      <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",color:"var(--wc-muted)",marginBottom:"14px"}}>
        {t("adminPages.reviews.hideNote")}
      </p>
      {loading?<Spinner/>:data.length===0?(
        <div style={{textAlign:"center",padding:"60px",color:"#6b7688",
          fontFamily:"'Inter',sans-serif"}}>{t("adminPages.reviews.none")}</div>
      ):data.map(r=>(
        <div key={r.id} className="data-row" style={{opacity:r.is_hidden?0.55:1}}>
          <div style={{display:"flex",justifyContent:"space-between",
            alignItems:"flex-start",flexWrap:"wrap",gap:"10px"}}>
            <div style={{flex:1,minWidth:0}}>
              <div style={{display:"flex",alignItems:"center",gap:"8px",marginBottom:"4px"}}>
                <span style={{color:"#fbbf24",fontSize:"14px"}}>{"★".repeat(r.rating)}{"☆".repeat(5-r.rating)}</span>
                {r.is_hidden && <span className="badge" style={{background:"#fef2f2",color:"#991b1b"}}>{t("adminPages.reviews.hiddenBadge")}</span>}
              </div>
              <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"var(--wc-muted)",margin:"0 0 4px"}}>
                {t("adminPages.reviews.forPrefix")} <strong>{r.doctors?.full_name||t("adminPages.reviews.doctorFallback")}</strong> {t("adminPages.reviews.byPrefix")} {r.users?.full_name||t("adminPages.reviews.patientFallback")}
              </p>
              {r.review_text && <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",
                color:"#1e293b",margin:0,fontStyle:"italic"}}>"{r.review_text}"</p>}
            </div>
            <button className="btn-sm" disabled={busyId===r.id} style={{background:r.is_hidden?"#dcfce7":"#fef2f2",
              color:r.is_hidden?"#15803d":"#991b1b"}}
              onClick={()=>toggleHidden(r.id)}>
              {r.is_hidden?t("adminPages.reviews.unhide"):t("adminPages.reviews.hide")}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
