/**
 * patient/HomeBookings.jsx — Patient views their home healthcare bookings
 */
import { useEffect, useState } from "react";
import { showToast } from "../../components/Toast";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Money } from "../../utils/currency";

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

const G = `
.hb{font-family:'Inter',sans-serif;color:#1e293b;background:#f0f6fc;min-height:100vh;}
.hb *{box-sizing:border-box;} .hb a{text-decoration:none;}
.hb h1,.hb h2{font-family:'Manrope',sans-serif;}
@keyframes spin{to{transform:rotate(360deg)}}
.bk-card{background:#fff;border:1px solid var(--wc-border);border-radius:13px;
  padding:16px;margin-bottom:12px;transition:all .22s;}
.bk-card:hover{box-shadow:0 6px 20px rgba(18,59,74,.08);}
`;

const BOOKING_STATUS = {
  pending:          {bg:"#fef9c3",color:"#854d0e"},
  confirmed:        {bg:"#dcfce7",color:"#15803d"},
  completed:        {bg:"#dbeafe",color:"#1e40af"},
  out_for_delivery: {bg:"#fff7ed",color:"#c2410c"},
  delivered:        {bg:"#dbeafe",color:"#1e40af"},
  cancelled:        {bg:"#fee2e2",color:"#991b1b"},
};

export default function HomeBookings() {
  const { t } = useTranslation();
  const [bookings, setBookings] = useState([]);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    document.title = "My Home Visits — We Care 4 'all'";
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("wc4a_token");
      const res   = await fetch(`${API}/home-healthcare/bookings/my`,
        { headers:{ Authorization:`Bearer ${token}` }});
      const json  = await res.json();
      setBookings(json.bookings || []);
    } catch { setBookings([]); }
    finally { setLoading(false); }
  };

  const handleCancel = async (id) => {
    if (!window.confirm(t("homeBookingsPage.confirmCancel"))) return;
    try {
      const token = localStorage.getItem("wc4a_token");
      const res = await fetch(`${API}/home-healthcare/bookings/${id}/cancel`,
        { method:"PUT", headers:{ Authorization:`Bearer ${token}` }});
      if (!res.ok) showToast(t("homeBookingsPage.cancelFailed"), "error");
      fetchBookings();
    } catch { showToast(t("homeBookingsPage.cancelFailed"), "error"); }
  };

  return (
    <div className="hb">
      <style>{G}</style>
      {/* Header */}
      <div style={{background:"linear-gradient(135deg,var(--wc-navy),var(--wc-navy-mid))",
        padding:"20px 16px 24px"}}>
        <div style={{maxWidth:"720px",margin:"0 auto",
          display:"flex",justifyContent:"space-between",
          alignItems:"center",flexWrap:"wrap",gap:"12px"}}>
          <div>
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",
              color:"rgba(255,255,255,.5)",marginBottom:"3px",
              textTransform:"uppercase",letterSpacing:"1px"}}>
              {t("homeBookingsPage.patientPortal")}
            </p>
            <h1 style={{fontSize:"clamp(18px,3vw,26px)",fontWeight:"700",
              color:"#fff",margin:0}}>
              {t("homeBookingsPage.heading")}
            </h1>
          </div>
          <div style={{display:"flex",gap:"8px",flexWrap:"wrap"}}>
            <Link to="/home-healthcare"
              style={{padding:"9px 16px",borderRadius:"8px",
                background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",
                color:"#fff",fontFamily:"'Inter',sans-serif",
                fontWeight:"600",fontSize:"13px"}}>
              {t("homeBookingsPage.bookNew")}
            </Link>
            <Link to="/patient/dashboard"
              style={{padding:"9px 16px",borderRadius:"8px",
                background:"rgba(255,255,255,.12)",
                border:"1px solid rgba(255,255,255,.22)",
                color:"#fff",fontFamily:"'Inter',sans-serif",
                fontWeight:"500",fontSize:"13px"}}>
              {t("homeBookingsPage.backToDashboard")}
            </Link>
          </div>
        </div>
      </div>

      <div style={{maxWidth:"720px",margin:"0 auto",padding:"20px 14px 40px"}}>
        {loading ? (
          <div style={{textAlign:"center",padding:"60px 0"}}>
            <div style={{width:"32px",height:"32px",border:"3px solid var(--wc-border)",
              borderTop:"3px solid var(--wc-green)",borderRadius:"50%",
              animation:"spin .8s linear infinite",margin:"0 auto 12px"}}/>
            <p style={{fontFamily:"'Inter',sans-serif",color:"#6b7688",
              fontSize:"14px"}}>{t("homeBookingsPage.loading")}</p>
          </div>
        ) : bookings.length === 0 ? (
          <div style={{textAlign:"center",padding:"60px 20px",
            background:"#fff",borderRadius:"16px",border:"1px solid var(--wc-border)"}}>
            <div style={{fontSize:"44px",marginBottom:"14px"}}>🏠</div>
            <h3 style={{fontSize:"20px",fontWeight:"700",color:"var(--wc-navy)",
              marginBottom:"8px"}}>{t("homeBookingsPage.none")}</h3>
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",
              color:"var(--wc-muted)",marginBottom:"20px"}}>
              {t("homeBookingsPage.noneDesc")}
            </p>
            <Link to="/home-healthcare"
              style={{padding:"12px 24px",borderRadius:"9px",
                background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",
                color:"#fff",fontFamily:"'Inter',sans-serif",
                fontWeight:"600",fontSize:"14px"}}>
              {t("homeBookingsPage.browseServices")}
            </Link>
          </div>
        ) : bookings.map(b => {
          const s   = BOOKING_STATUS[b.booking_status]||BOOKING_STATUS.pending;
          const svc = b.home_healthcare_services;
          const canCancel = ["pending","confirmed"].includes(b.booking_status);
          return (
            <div key={b.id} className="bk-card">
              <div style={{display:"flex",justifyContent:"space-between",
                alignItems:"flex-start",marginBottom:"10px",
                flexWrap:"wrap",gap:"8px"}}>
                <div>
                  <h3 style={{fontFamily:"'Inter',sans-serif",fontSize:"15px",
                    fontWeight:"700",color:"var(--wc-navy)",margin:"0 0 3px"}}>
                    {svc?.name || t("homeBookingsPage.homeVisitFallback")}
                  </h3>
                  {svc?.description && (
                    <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",
                      color:"#6b7688",margin:0}}>{svc.description}</p>
                  )}
                </div>
                <span style={{background:s.bg,color:s.color,fontSize:"11px",
                  fontWeight:"700",padding:"3px 10px",borderRadius:"50px",
                  fontFamily:"'Inter',sans-serif",whiteSpace:"nowrap"}}>
                  {t(`homeBookingsPage.status.${b.booking_status}`, b.booking_status)}
                </span>
              </div>

              {/* Details grid */}
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(150px,100%),1fr))",
                gap:"6px",padding:"10px",background:"var(--wc-warm-white)",
                borderRadius:"8px",marginBottom:"10px"}}>
                {[["📅",t("homeBookingsPage.date"),new Date(b.booking_date).toLocaleDateString("en-IN",
                    {day:"numeric",month:"short",year:"numeric"})],
                  ["🕐",t("homeBookingsPage.time"),b.time_slot||t("homeBookingsPage.dash")],
                  ["📍",t("homeBookingsPage.address"),b.visit_address||t("homeBookingsPage.dash")],
                  ["💰",t("homeBookingsPage.price"),b.calculated_price
                    ?<Money amount={parseFloat(b.calculated_price)}/>
                    :t("homeBookingsPage.dash")],
                ].map(([ic,lbl,val])=>(
                  <div key={lbl}>
                    <p style={{fontFamily:"'Inter',sans-serif",fontSize:"10px",
                      color:"#6b7688",margin:"0 0 1px"}}>{ic} {lbl}</p>
                    <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",
                      fontWeight:"600",color:"#374151",margin:0,
                      overflow:"hidden",textOverflow:"ellipsis",
                      whiteSpace:"nowrap"}}>{val}</p>
                  </div>
                ))}
              </div>

              {b.staff_assigned && (
                <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",
                  color:"#15803d",marginBottom:"8px",padding:"7px 10px",
                  background:"var(--wc-sage)",borderRadius:"7px",margin:"0 0 10px"}}>
                  {t("homeBookingsPage.staffAssigned",{name:b.staff_assigned})}
                </p>
              )}

              {b.notes && (
                <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",
                  color:"var(--wc-muted)",fontStyle:"italic",marginBottom:"10px",
                  padding:"7px 10px",background:"var(--wc-warm-white)",borderRadius:"7px"}}>
                  "{b.notes}"
                </p>
              )}

              <div style={{display:"flex",gap:"8px",flexWrap:"wrap"}}>
                {canCancel && (
                  <button onClick={()=>handleCancel(b.id)}
                    style={{padding:"8px 16px",borderRadius:"8px",
                      border:"1.5px solid #fecaca",background:"#fff",
                      color:"#dc2626",fontFamily:"'Inter',sans-serif",
                      fontWeight:"600",fontSize:"12px",cursor:"pointer"}}>
                    {t("homeBookingsPage.cancelVisit")}
                  </button>
                )}
                <span style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",
                  color:"#6b7688",alignSelf:"center"}}>
                  #{b.id?.slice(-8).toUpperCase()}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
