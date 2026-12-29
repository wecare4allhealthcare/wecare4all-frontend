import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { showToast } from "../../../components/Toast";
import { adminFetch, API, Spinner, BarChart } from "./shared";


export default function Analytics({ token }) {
  const { t } = useTranslation();
  const [data,    setData]    = useState(null);
  const [conversions, setConversions] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(()=>{
    (async()=>{
      setLoading(true);
      try{
        const res  = await adminFetch(`${API}/admin/analytics`,
          {headers:{Authorization:`Bearer ${token}`}});
        const json = await res.json();
        setData(json);
        try {
          const cRes = await adminFetch(`${API}/admin/analytics/conversions`, {headers:{Authorization:`Bearer ${token}`}});
          if (cRes.ok) setConversions(await cRes.json());
        } catch { setConversions(null); }
      }catch{setData(null);}
      finally{setLoading(false);}
    })();
  },[]);

  const exportCSV = async () => {
    try{
      const res  = await adminFetch(`${API}/admin/export/appointments`,
        {headers:{Authorization:`Bearer ${token}`}});
      const blob = await res.blob();
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href     = url;
      a.download = `appointments_${new Date().toISOString().slice(0,10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }catch{showToast(t("adminPages.analytics.exportFailed"), "error");}
  };

  if(loading) return <Spinner/>;
  if(!data)   return (
    <div style={{textAlign:"center",padding:"48px 0",color:"#6b7688",
      fontFamily:"'Inter',sans-serif"}}>
      {t("adminPages.analytics.unavailable")}
    </div>
  );

  const monthLabels = t("adminPages.analytics.months",{returnObjects:true});
  const revenueData  = (data.monthly_revenue||[]).map((v,i)=>
    ({label:monthLabels[i],value:v}));
  const apptData     = (data.monthly_appointments||[]).map((v,i)=>
    ({label:monthLabels[i],value:v}));

  return(
    <div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",
        marginBottom:"20px",flexWrap:"wrap",gap:"10px"}}>
        <h2 style={{fontSize:"22px",fontWeight:"700",color:"var(--wc-navy)",margin:0}}>
          {t("adminPages.analytics.heading")}
        </h2>
        <button onClick={exportCSV} className="btn-sm btn-navy"
          style={{padding:"9px 18px",fontSize:"13px"}}>
          {t("adminPages.analytics.exportCsv")}
        </button>
      </div>

      {/* KPI cards */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(min(160px,100%),1fr))",
        gap:"12px",marginBottom:"24px"}}>
        {[
          {label:t("adminPages.analytics.kpi.totalRevenue"),   value:`₹${(data.total_revenue||0).toLocaleString("en-IN")}`,
           icon:"💰",color:"var(--wc-green)",bg:"var(--wc-sage)"},
          {label:t("adminPages.analytics.kpi.avgPerPatient"), value:`₹${data.avg_revenue_per_patient||0}`,
           icon:"📊",color:"var(--wc-teal)",bg:"#eff8ff"},
          {label:t("adminPages.analytics.kpi.completionRate"), value:`${data.completion_rate||0}%`,
           icon:"✅",color:"#7c3aed",bg:"#faf5ff"},
          {label:t("adminPages.analytics.kpi.cancellationRate"),value:`${data.cancellation_rate||0}%`,
           icon:"❌",color:"#dc2626",bg:"#fef2f2"},
          {label:t("adminPages.analytics.kpi.thisMonthAppts"),value:data.this_month_appointments||0,
           icon:"📅",color:"#d97706",bg:"#fffbeb"},
          {label:t("adminPages.analytics.kpi.thisMonthRev"),  value:`₹${(data.this_month_revenue||0).toLocaleString("en-IN")}`,
           icon:"📈",color:"var(--wc-green)",bg:"var(--wc-sage)"},
        ].map(({label,value,icon,color,bg})=>(
          <div key={label} className="stat-card"
            style={{background:bg,border:`1px solid ${color}22`}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
              <div>
                <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",
                  color:"var(--wc-muted)",margin:"0 0 5px"}}>{label}</p>
                <p style={{fontFamily:"'Manrope',sans-serif",fontSize:"22px",
                  fontWeight:"700",color,margin:0,lineHeight:1}}>{value}</p>
              </div>
              <span style={{fontSize:"18px"}}>{icon}</span>
            </div>
          </div>
        ))}
      </div>

      {conversions?.counts && (
        <div style={{background:"#fff",border:"1px solid var(--wc-border)",borderRadius:"14px",padding:"20px",marginBottom:"24px"}}>
          <h3 style={{fontSize:"16px",fontWeight:"700",color:"var(--wc-navy)",margin:"0 0 12px"}}>
            Conversion summary (last 31 days)
          </h3>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(min(140px,100%),1fr))",gap:"10px"}}>
            {[
              ["WhatsApp clicks", conversions.counts.whatsapp_click],
              ["Phone clicks", conversions.counts.phone_click],
              ["Enquiries", conversions.counts.enquiry_submit],
              ["Appointments booked", conversions.counts.appointment_book],
              ["Second opinions", conversions.counts.second_opinion_submit],
            ].map(([label, value]) => (
              <div key={label} style={{background:"var(--wc-warm-white)",borderRadius:"10px",padding:"12px"}}>
                <p style={{margin:0,fontSize:"11px",color:"var(--wc-muted)",fontFamily:"'Inter',sans-serif"}}>{label}</p>
                <p style={{margin:"4px 0 0",fontSize:"22px",fontWeight:"700",color:"var(--wc-navy)",fontFamily:"'Manrope',sans-serif"}}>{value||0}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Charts */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(280px,100%),1fr))",
        gap:"16px",marginBottom:"24px"}}>
        <div style={{background:"#fff",border:"1px solid var(--wc-border)",
          borderRadius:"14px",padding:"20px"}}>
          <BarChart
            data={revenueData}
            color="var(--wc-green)"
            title={t("adminPages.analytics.monthlyRevenue")}/>
        </div>
        <div style={{background:"#fff",border:"1px solid var(--wc-border)",
          borderRadius:"14px",padding:"20px"}}>
          <BarChart
            data={apptData}
            color="var(--wc-teal)"
            title={t("adminPages.analytics.monthlyAppointments")}/>
        </div>
      </div>

      {/* Top doctors */}
      {data.top_doctors?.length>0&&(
        <div style={{background:"#fff",border:"1px solid var(--wc-border)",
          borderRadius:"14px",padding:"20px",marginBottom:"16px"}}>
          <h3 style={{fontSize:"16px",fontWeight:"700",color:"var(--wc-navy)",
            marginBottom:"14px"}}>
            {t("adminPages.analytics.topDoctors")}
          </h3>
          {data.top_doctors.map((d,i)=>(
            <div key={d.id} className="data-row"
              style={{display:"flex",justifyContent:"space-between",
                alignItems:"center",flexWrap:"wrap",gap:"8px"}}>
              <div style={{display:"flex",alignItems:"center",gap:"10px"}}>
                <span style={{background:"var(--wc-sage)",color:"var(--wc-green)",
                  fontFamily:"'Inter',sans-serif",fontWeight:"700",
                  fontSize:"13px",width:"26px",height:"26px",borderRadius:"50%",
                  display:"flex",alignItems:"center",justifyContent:"center",
                  flexShrink:0}}>
                  {i+1}
                </span>
                <div>
                  <p style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",
                    fontWeight:"600",color:"var(--wc-navy)",margin:0}}>{d.full_name}</p>
                  <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",
                    color:"#6b7688",margin:0}}>{d.specialization}</p>
                </div>
              </div>
              <div style={{textAlign:"right"}}>
                <p style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",
                  fontWeight:"700",color:"var(--wc-green)",margin:0}}>
                  {t("adminPages.analytics.appointmentsCount",{count:d.appointment_count})}
                </p>
                <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",
                  color:"#6b7688",margin:0}}>
                  {t("adminPages.analytics.revenueLabel",{amount:(d.revenue||0).toLocaleString("en-IN")})}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Specialty breakdown */}
      {data.specialty_breakdown?.length>0&&(
        <div style={{background:"#fff",border:"1px solid var(--wc-border)",
          borderRadius:"14px",padding:"20px"}}>
          <h3 style={{fontSize:"16px",fontWeight:"700",color:"var(--wc-navy)",marginBottom:"14px"}}>
            {t("adminPages.analytics.byspecialty")}
          </h3>
          {data.specialty_breakdown.map(s=>{
            const pct=Math.round((s.count/(data.this_month_appointments||1))*100);
            return(
              <div key={s.specialization} style={{marginBottom:"12px"}}>
                <div style={{display:"flex",justifyContent:"space-between",
                  marginBottom:"4px"}}>
                  <span style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",
                    color:"#374151"}}>{s.specialization||t("adminPages.analytics.generalSpecialty")}</span>
                  <span style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",
                    fontWeight:"600",color:"var(--wc-navy)"}}>{s.count}</span>
                </div>
                <div style={{height:"6px",background:"#f1f5f9",borderRadius:"3px",overflow:"hidden"}}>
                  <div style={{height:"100%",borderRadius:"3px",
                    background:"linear-gradient(90deg,var(--wc-green),var(--wc-green-dark))",
                    width:`${Math.min(pct,100)}%`,transition:"width .5s"}}/>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
