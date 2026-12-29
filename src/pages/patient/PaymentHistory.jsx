/**
 * patient/PaymentHistory.jsx — Phase C
 * Shows all patient payments across services, with category filters and Pay Now.
 */
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import InlinePayment from "../../components/InlinePayment";

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

const G = `
.ph{font-family:'Inter',sans-serif;color:#1e293b;background:#f0f6fc;min-height:100vh;}
.ph *{box-sizing:border-box;} .ph a{text-decoration:none;}
.ph h1,.ph h2{font-family:'Manrope',sans-serif;}
@keyframes spin{to{transform:rotate(360deg)}}
.pay-card{background:#fff;border:1px solid var(--wc-border);border-radius:13px;
  padding:16px;margin-bottom:12px;transition:all .22s;}
.pay-card:hover{box-shadow:0 6px 20px rgba(18,59,74,.09);}
.pay-filters{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px;}
.pay-chip{padding:7px 14px;border-radius:50px;border:1.5px solid var(--wc-border);background:#fff;
  color:var(--wc-muted);font-family:'Inter',sans-serif;font-weight:600;font-size:12.5px;cursor:pointer;white-space:nowrap;}
.pay-chip[aria-pressed="true"]{border-color:var(--wc-green);background:var(--wc-sage);color:var(--wc-green);}
.pay-now{display:inline-block;margin-top:8px;padding:7px 14px;border-radius:8px;border:none;cursor:pointer;
  background:linear-gradient(135deg,var(--wc-green),var(--wc-green-dark));color:#fff;
  font-family:'Inter',sans-serif;font-weight:700;font-size:12.5px;white-space:nowrap;}
@media(max-width:520px){.pay-filters{flex-wrap:nowrap;overflow-x:auto;padding-bottom:6px;}}
`;

const STATUS = {
  paid:                 {bg:"#dcfce7",color:"#15803d",label:"✅ Paid"},
  created:              {bg:"#fef9c3",color:"#854d0e",label:"⏳ Pending"},
  pending:              {bg:"#fef9c3",color:"#854d0e",label:"⏳ Pending"},
  pending_verification: {bg:"#eff6ff",color:"#1d4ed8",label:"🔎 Verifying"},
  refund_pending:       {bg:"#fff7ed",color:"#c2410c",label:"↩️ Refund pending"},
  refunded:             {bg:"#f5f3ff",color:"#6d28d9",label:"↩️ Refunded"},
  failed:               {bg:"#fee2e2",color:"#991b1b",label:"❌ Failed"},
};

const CATEGORIES = {
  all: "All", appointment: "Appointments", lab: "Lab Tests", pharmacy: "Pharmacy",
  physiotherapy: "Physiotherapy", home_care: "Home Care", plan: "Plans",
};

const METHODS = {
  razorpay: "Razorpay", stripe: "Card (Stripe)", manual_upi: "UPI / Bank transfer",
  company: "Covered by employer", plan_credit: "Family Plan credit",
};
const COVERED = ["company", "plan_credit"];

// /payment-history returns major units: rupees, or dollars for legacy Stripe.
function formatAmount(p) {
  const amt = Number(p.amount || 0);
  return (p.currency || "INR") === "USD"
    ? `$${amt.toLocaleString("en-US", {minimumFractionDigits:2, maximumFractionDigits:2})}`
    : `₹${amt.toLocaleString("en-IN", {maximumFractionDigits:2})}`;
}

function formatDate(value) {
  const d = value ? new Date(value) : null;
  return d && !isNaN(d) ? d.toLocaleDateString("en-IN", {day:"numeric",month:"short",year:"numeric"}) : "";
}

// Older backend: /payments/my stores Razorpay amounts in paise.
function fromLegacy(p) {
  const appt = p.appointments || {};
  const usd = (p.currency || "INR") === "USD";
  return {
    id: p.id, category: "appointment", source_id: appt.id, title: appt.patient_name,
    amount: usd ? (p.amount || 0) : (p.amount || 0) / 100, currency: usd ? "USD" : "INR",
    status: p.status, service_date: appt.appointment_date, created_at: p.created_at,
    reference: p.razorpay_payment_id || p.razorpay_order_id || p.stripe_payment_intent_id || p.stripe_session_id,
    can_pay: ["created","failed"].includes(p.status) && !!appt.id && appt.payment_status === "pending"
      && ["pending","approved"].includes(appt.status),
    pay_mode: "link", link: `/patient/payment/${appt.id}`,
  };
}

export default function PaymentHistory() {
  const { t } = useTranslation();
  const [payments, setPayments] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [failed,   setFailed]   = useState(false);
  const [missing,  setMissing]  = useState([]);
  const [category, setCategory] = useState("all");
  const [payingId, setPayingId] = useState(null);
  const [notice,   setNotice]   = useState("");

  const fetchPayments = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    setFailed(false);
    try {
      const opts = {headers:{Authorization:`Bearer ${localStorage.getItem("wc4a_token")}`}};
      let res = await fetch(`${API}/payment-history`, opts);
      const legacy = res.status === 404;
      if (legacy) res = await fetch(`${API}/payments/my`, opts);
      if (!res.ok) throw new Error();
      const json = await res.json();
      const data = json.payments || [];
      setPayments(legacy ? data.map(fromLegacy) : data);
      setMissing(json.unavailable_categories || []);
    } catch { if (!quiet) { setPayments([]); setFailed(true); } }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    document.title = "Payment History — We Care 4 'all'";
    fetchPayments();
  }, [fetchPayments]);

  const categoryLabel = (c) => t(`paymentHistoryPage.categories.${c}`, CATEGORIES[c] || c);
  const visible = category === "all" ? payments : payments.filter(p => p.category === category);
  // INR only, and only money the patient paid themselves.
  const total = visible.filter(p => p.status === "paid" && (p.currency || "INR") === "INR" && !COVERED.includes(p.method))
    .reduce((s, p) => s + Number(p.amount || 0), 0);

  const onPaid = (id, status) => {
    setPayingId(null);
    setPayments(list => list.map(p => p.id === id ? {...p, status, can_pay:false} : p));
    setNotice(status === "paid"
      ? t("paymentHistoryPage.paidNotice", "✅ Payment received. Thank you!")
      : t("paymentHistoryPage.submittedNotice", "⏳ Payment submitted. We'll verify it shortly."));
    fetchPayments(true);
  };

  return (
    <div className="ph">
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
              {t("paymentHistoryPage.patientPortal")}
            </p>
            <h1 style={{fontSize:"clamp(18px,3vw,26px)",fontWeight:"700",
              color:"#fff",margin:0}}>
              {t("paymentHistoryPage.heading")}
            </h1>
          </div>
          <Link to="/patient/dashboard" style={{padding:"9px 18px",borderRadius:"8px",
            background:"rgba(255,255,255,.12)",
            border:"1px solid rgba(255,255,255,.22)",
            color:"#fff",fontFamily:"'Inter',sans-serif",
            fontWeight:"500",fontSize:"13px"}}>
            {t("paymentHistoryPage.backToDashboard")}
          </Link>
        </div>
      </div>

      <div style={{maxWidth:"720px",margin:"0 auto",padding:"20px 14px 40px"}}>
        {/* Summary */}
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(150px,100%),1fr))",gap:"12px",
          marginBottom:"20px"}}>
          {[[t("paymentHistoryPage.totalPaid"),  formatAmount({amount:total}), "var(--wc-green)"],
            [t("paymentHistoryPage.transactions"), visible.length,                     "var(--wc-teal)"],
          ].map(([l,v,c])=>(
            <div key={l} style={{background:"#fff",border:"1px solid var(--wc-border)",
              borderRadius:"12px",padding:"16px",textAlign:"center"}}>
              <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",
                color:"#6b7688",margin:"0 0 5px"}}>{l}</p>
              <p style={{fontFamily:"'Manrope',sans-serif",fontSize:"26px",
                fontWeight:"700",color:c,margin:0,lineHeight:1}}>{v}</p>
            </div>
          ))}
        </div>

        {notice && (
          <p role="status" style={{background:"var(--wc-sage)",border:"1px solid #86efac",borderRadius:"10px",
            padding:"12px 14px",fontSize:"13px",color:"#15803d",margin:"0 0 16px"}}>{notice}</p>
        )}
        {missing.length > 0 && (
          <p role="alert" style={{background:"#fffbeb",border:"1px solid #fde68a",borderRadius:"10px",
            padding:"12px 14px",fontSize:"13px",color:"#92400e",margin:"0 0 16px"}}>
            {t("paymentHistoryPage.partial", "Some payments couldn't be loaded:")} {missing.map(categoryLabel).join(", ")}.{" "}
            <button type="button" onClick={()=>fetchPayments()} style={{border:"none",background:"none",padding:0,
              color:"inherit",fontWeight:700,textDecoration:"underline",cursor:"pointer",fontFamily:"inherit"}}>
              {t("paymentHistoryPage.retry", "Try again")}
            </button>
          </p>
        )}

        {!loading && payments.length > 0 && (
          <div className="pay-filters" role="group" aria-label={t("paymentHistoryPage.filterLabel", "Filter by category")}>
            {Object.keys(CATEGORIES).map(c => {
              const n = c === "all" ? payments.length : payments.filter(p => p.category === c).length;
              // Hide empty Lab Tests chips so historical lab rows stay
              // visible when they exist, without offering a dead filter.
              if (c === "lab" && n === 0) return null;
              return (
                <button key={c} type="button" className="pay-chip" aria-pressed={category === c}
                  onClick={()=>{ setCategory(c); setPayingId(null); }}>
                  {categoryLabel(c)} ({n})
                </button>
              );
            })}
          </div>
        )}

        {/* Payment list */}
        {loading ? (
          <div style={{textAlign:"center",padding:"48px 0"}}>
            <div style={{width:"32px",height:"32px",border:"3px solid var(--wc-border)",
              borderTop:"3px solid var(--wc-green)",borderRadius:"50%",
              animation:"spin .8s linear infinite",margin:"0 auto 12px"}}/>
            <p style={{fontFamily:"'Inter',sans-serif",color:"#6b7688"}}>
              {t("paymentHistoryPage.loading")}
            </p>
          </div>
        ) : failed ? (
          <div role="alert" style={{textAlign:"center",padding:"40px 20px",background:"#fff",
            borderRadius:"14px",border:"1px solid var(--wc-border)"}}>
            <p style={{fontSize:"14px",color:"var(--wc-muted)",margin:"0 0 8px"}}>
              {t("paymentHistoryPage.loadFailed", "Couldn't load your payment history.")}
            </p>
            <button type="button" className="pay-now" onClick={()=>fetchPayments()}>
              {t("paymentHistoryPage.retry", "Try again")}
            </button>
          </div>
        ) : payments.length > 0 && visible.length === 0 ? (
          <p style={{textAlign:"center",padding:"32px 20px",background:"#fff",borderRadius:"14px",
            border:"1px solid var(--wc-border)",fontSize:"14px",color:"var(--wc-muted)",margin:0}}>
            {t("paymentHistoryPage.noneInCategory", "No payments in this category yet.")}
          </p>
        ) : payments.length === 0 ? (
          <div style={{textAlign:"center",padding:"48px 20px",background:"#fff",
            borderRadius:"14px",border:"1px solid var(--wc-border)"}}>
            <div style={{fontSize:"40px",marginBottom:"12px"}}>💳</div>
            <h3 style={{fontSize:"18px",fontWeight:"700",color:"var(--wc-navy)",
              marginBottom:"8px"}}>{t("paymentHistoryPage.none")}</h3>
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",
              color:"var(--wc-muted)",marginBottom:"18px"}}>
              {t("paymentHistoryPage.noneDesc")}
            </p>
            <Link to="/doctors" style={{padding:"11px 22px",borderRadius:"9px",
              background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",
              color:"#fff",fontFamily:"'Inter',sans-serif",
              fontWeight:"600",fontSize:"14px"}}>
              {t("paymentHistoryPage.findDoctorBtn")}
            </Link>
          </div>
        ) : visible.map(p => {
          const s   = STATUS[p.status] || STATUS.created;
          const covered = COVERED.includes(p.method);
          const open = payingId === p.id;
          const statusText = p.method === "plan_credit" && p.status === "refunded"
            ? t("paymentHistoryPage.creditReturned", "↩️ Credit returned")
            : t(`paymentHistoryPage.status.${p.status === "pending" ? "created" : p.status}`, STATUS[p.status]?.label || p.status);
          return (
            <div key={p.id} className="pay-card">
              <div style={{display:"flex",justifyContent:"space-between",
                alignItems:"flex-start",flexWrap:"wrap",gap:"8px"}}>
                <div style={{flex:"1 1 220px",minWidth:0,overflowWrap:"anywhere"}}>
                  <p style={{fontSize:"11px",fontWeight:"700",textTransform:"uppercase",letterSpacing:".5px",
                    color:"var(--wc-teal)",margin:"0 0 4px"}}>{categoryLabel(p.category)}</p>
                  <div style={{display:"flex",alignItems:"center",gap:"8px",
                    marginBottom:"6px",flexWrap:"wrap"}}>
                    <strong style={{fontFamily:"'Inter',sans-serif",
                      fontSize:"14px",color:"var(--wc-navy)"}}>
                      {p.title || t("paymentHistoryPage.consultationFallback")}
                    </strong>
                    <span style={{background:s.bg,color:s.color,
                      fontSize:"11px",fontWeight:"700",padding:"2px 9px",
                      borderRadius:"50px",fontFamily:"'Inter',sans-serif"}}>
                      {statusText}
                    </span>
                  </div>
                  {p.description && (
                    <p style={{fontSize:"12.5px",color:"#475569",margin:"0 0 6px"}}>{p.description}</p>
                  )}
                  <div style={{display:"flex",gap:"6px 14px",flexWrap:"wrap"}}>
                    {[["📅",formatDate(p.service_date || p.created_at)],
                      ["💳",METHODS[p.method] ? t(`paymentHistoryPage.methods.${p.method}`, METHODS[p.method]) : ""],
                      ["🔖",p.reference ? String(p.reference).slice(-8) : ""],
                    ].map(([ic,v])=>v&&(
                      <span key={ic} style={{fontFamily:"'Inter',sans-serif",
                        fontSize:"12px",color:"var(--wc-muted)"}}>
                        {ic} {v}
                      </span>
                    ))}
                  </div>
                </div>
                <div style={{textAlign:"right",flexShrink:0,marginLeft:"auto"}}>
                  <p style={{fontFamily:"'Manrope',sans-serif",
                    fontSize:"22px",fontWeight:"700",
                    color: p.status==="paid" ? "var(--wc-green)" : "#6b7688",
                    margin:0,lineHeight:1}}>
                    {covered ? t("paymentHistoryPage.covered", "Covered") : formatAmount(p)}
                  </p>
                  {p.can_pay && (p.pay_mode === "inline" ? (
                    <button type="button" className="pay-now" aria-expanded={open}
                      onClick={()=>{ setNotice(""); setPayingId(open ? null : p.id); }}>
                      {open ? t("paymentHistoryPage.close", "Close") : t("paymentHistoryPage.payNow")}
                    </button>
                  ) : p.link && (
                    <Link to={p.link} className="pay-now">{t("paymentHistoryPage.payNow")}</Link>
                  ))}
                </div>
              </div>
              {open && p.can_pay && (
                <div style={{marginTop:"14px",paddingTop:"14px",borderTop:"1px solid var(--wc-border)"}}>
                  <InlinePayment category={p.category} id={p.source_id} amount={p.amount}
                    description={p.title} onDone={(status)=>onPaid(p.id, status)} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
