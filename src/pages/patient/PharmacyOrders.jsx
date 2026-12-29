/**
 * patient/PharmacyOrders.jsx — "send my prescription to the pharmacy"
 * and track its delivery status. Reuses GET /appointments/my (already
 * used by the main patient Dashboard) rather than a new endpoint,
 * since that response already embeds prescription_items for completed
 * appointments — see app/routes/appointments.py.
 */
import { useEffect, useState } from "react";
import { Money } from "../../utils/currency";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { showToast } from "../../components/Toast";
import ManualUpiPayment from "../../components/ManualUpiPayment";
import { loadRazorpayScript, openRazorpayCheckout, razorpayFailureMessage } from "../../utils/razorpayCheckout";

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

const G = `
.po{font-family:'Inter',sans-serif;color:#1e293b;background:#f0f6fc;min-height:100vh;}
.po *{box-sizing:border-box;} .po a{text-decoration:none;}
.po h1,.po h2{font-family:'Manrope',sans-serif;}
@keyframes spin{to{transform:rotate(360deg)}}
.po-card{background:#fff;border:1px solid var(--wc-border);border-radius:14px;padding:16px 18px;margin-bottom:12px;}
.po-inp{width:100%;border:1.5px solid var(--wc-border);border-radius:9px;padding:10px 13px;
  font-family:'Inter',sans-serif;font-size:14px;color:#1e293b;background:var(--wc-warm-white);outline:none;}
`;

const STATUS_META = {
  pending:          { label:"Order Placed",      bg:"#fef9c3", color:"#854d0e" },
  confirmed:        { label:"Confirmed",          bg:"#eff8ff", color:"var(--wc-teal)" },
  preparing:        { label:"Preparing",          bg:"#faf5ff", color:"#7c3aed" },
  out_for_delivery: { label:"Out for Delivery",   bg:"#fff7ed", color:"#c2410c" },
  delivered:        { label:"Delivered",          bg:"var(--wc-sage)", color:"#15803d" },
  cancelled:        { label:"Cancelled",          bg:"#fef2f2", color:"#991b1b" },
};

export default function PharmacyOrders() {
  const { user } = useAuth();
  const token = typeof window !== "undefined" ? localStorage.getItem("wc4a_token") : null;
  const [orders,       setOrders]       = useState(null); // null = loading
  const [appointments, setAppointments] = useState([]);
  const [pharmacies,   setPharmacies]   = useState([]);
  const [selectedPharmacy, setSelectedPharmacy] = useState("");
  const [showForm,     setShowForm]     = useState(false);
  const [selectedAppt, setSelectedAppt] = useState("");
  const [detailsOrderId, setDetailsOrderId] = useState(null); // set when filling in details for an order a doctor/admin already sent
  const [form,          setForm]        = useState({
    delivery_address: "", delivery_city: "", delivery_pincode: "",
    contact_mobile: user?.mobile || "",
  });
  const [saving, setSaving] = useState(false);
  const [err,    setErr]    = useState("");
  const [payingOrderId, setPayingOrderId] = useState(null); // order currently showing the QR/UPI panel
  const [paymentSettings, setPaymentSettings] = useState(null);

  const fetchAll = async () => {
    try {
      const [ordersRes, apptRes, pharmRes] = await Promise.all([
        fetch(`${API}/pharmacy/orders`, { headers:{ Authorization:`Bearer ${token}` }}),
        fetch(`${API}/appointments/my`, { headers:{ Authorization:`Bearer ${token}` }}),
        fetch(`${API}/pharmacies`, { headers:{ Authorization:`Bearer ${token}` }}),
      ]);
      const ordersJson = await ordersRes.json();
      const apptJson   = await apptRes.json();
      const pharmJson  = await pharmRes.json();
      setOrders(ordersJson.orders || []);
      setAppointments(apptJson.appointments || []);
      setPharmacies(pharmJson.pharmacies || []);
    } catch { setOrders([]); }
  };
  useEffect(() => {
    fetchAll();
    (async () => {
      try {
        const res = await fetch(`${API}/payment-settings`);
        setPaymentSettings(await res.json());
      } catch { setPaymentSettings({ manual_upi_enabled: false }); }
    })();
  }, []);

  // Appointments that HAVE a prescription (typed medicines OR an
  // uploaded prescription image) and don't currently have an order
  // still IN PROGRESS — those are worth offering in the "send to
  // pharmacy" picker. Fixed (Aug 2026, alongside the new "Reorder"
  // button below): this used to exclude an appointment forever once
  // ANY non-cancelled order existed for it — matches the backend fix
  // in create_order (routes/pharmacy.py), which now only blocks while
  // an order is genuinely still in flight, not once it's been
  // delivered.
  const eligible = appointments.filter(a => {
    const hasPrescription = (a.prescription_items||[]).length > 0 || !!a.prescription_image_path;
    if (a.status !== "completed" || !hasPrescription) return false;
    const hasInProgressOrder = (orders||[]).some(o => o.appointment_id === a.id && !["cancelled","delivered"].includes(o.status));
    return !hasInProgressOrder;
  });

  const openForm = () => {
    setDetailsOrderId(null);
    setSelectedAppt(eligible[0]?.id || "");
    setSelectedPharmacy(pharmacies[0]?.id || "");
    setForm({ delivery_address:"", delivery_city:"", delivery_pincode:"", contact_mobile:user?.mobile||"" });
    setErr(""); setShowForm(true);
  };

  // New (Aug 2026 — "Prescription Reorder Shortcut"): one click from a
  // delivered order straight to the New Order form with that exact
  // prescription pre-selected, instead of the patient having to open
  // "New Order" and hunt through the appointment dropdown for the
  // right one. Delivery address/mobile pre-filled from their last
  // order too, since a reorder is very likely going to the same place.
  const openReorderForm = (order) => {
    setDetailsOrderId(null);
    setSelectedAppt(order.appointment_id || "");
    setSelectedPharmacy(order.pharmacy_id || pharmacies[0]?.id || "");
    setForm({
      delivery_address: order.delivery_address || "",
      delivery_city: order.delivery_city || "",
      delivery_pincode: order.delivery_pincode || "",
      contact_mobile: order.contact_mobile || user?.mobile || "",
    });
    setErr(""); setShowForm(true);
  };

  const openDetailsForm = (order) => {
    setDetailsOrderId(order.id);
    setForm({ delivery_address:"", delivery_city:"", delivery_pincode:"", contact_mobile:user?.mobile||"" });
    setErr(""); setShowForm(true);
  };

  const [payingRazorpayId, setPayingRazorpayId] = useState(null);
  const payViaRazorpay = async (orderId) => {
    if (payingRazorpayId) return;
    setPayingRazorpayId(orderId);
    const loaded = await loadRazorpayScript();
    if (!loaded) { showToast("Couldn't load payment gateway.", "error"); setPayingRazorpayId(null); return; }
    try {
      const res = await fetch(`${API}/pharmacy/orders/${orderId}/create-order`, {
        method: "POST", headers: { Authorization: `Bearer ${token}` },
      });
      const order = await res.json();
      if (!res.ok) { showToast(order.detail || "Couldn't start payment.", "error"); setPayingRazorpayId(null); return; }

      openRazorpayCheckout({
        order,
        description: "Pharmacy Order",
        onSuccess: async (response) => {
          const vRes = await fetch(`${API}/pharmacy/orders/verify`, {
            method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }),
          });
          if (vRes.ok) { showToast("Payment successful!", "success"); fetchAll(); }
          else showToast("Payment received but verification failed. Contact support.", "error");
          setPayingRazorpayId(null);
        },
        onDismiss: () => {
          setPayingRazorpayId(null);
          showToast("Payment window closed. You can try again when ready.", "info");
        },
        onFailed: (response) => {
          setPayingRazorpayId(null);
          showToast(razorpayFailureMessage(response), "error");
        },
      });
    } catch { showToast("Payment error.", "error"); setPayingRazorpayId(null); }
  };

  const submit = async () => {
    if (saving) return;
    setSaving(true); setErr("");
    if (!detailsOrderId && !selectedAppt) { setErr("Please choose which prescription to send"); setSaving(false); return; }
    if (!detailsOrderId && !selectedPharmacy) { setErr("Please choose a pharmacy"); setSaving(false); return; }
    if (!form.delivery_address.trim()) { setErr("Please enter your delivery address"); setSaving(false); return; }
    if (!form.contact_mobile.trim()) { setErr("Please enter a contact number"); setSaving(false); return; }
    try {
      const url    = detailsOrderId ? `${API}/pharmacy/orders/${detailsOrderId}/delivery-details` : `${API}/pharmacy/orders`;
      const method = detailsOrderId ? "PUT" : "POST";
      const body   = detailsOrderId ? form : { appointment_id: selectedAppt, pharmacy_id: selectedPharmacy, ...form };
      const res  = await fetch(url, {
        method,
        headers:{ "Content-Type":"application/json", Authorization:`Bearer ${token}` },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) { setErr(json.detail || "Couldn't send to pharmacy"); return; }
      showToast(detailsOrderId ? "Delivery details added." : "Sent to pharmacy — they'll confirm shortly.", "success");
      setShowForm(false);
      fetchAll();
    } catch { setErr("Network error"); }
    finally { setSaving(false); }
  };

  const cancelOrder = async (id) => {
    if (!window.confirm("Cancel this pharmacy order?")) return;
    try {
      const res = await fetch(`${API}/pharmacy/orders/${id}/cancel`, { method:"PUT", headers:{ Authorization:`Bearer ${token}` }});
      if (!res.ok) { const j = await res.json(); showToast(j.detail || "Couldn't cancel", "error"); return; }
      fetchAll();
    } catch { showToast("Network error", "error"); }
  };

  return (
    <div className="po">
      <style>{G}</style>
      <div style={{background:"linear-gradient(135deg,var(--wc-navy),var(--wc-navy-mid))",padding:"28px 24px"}}>
        <div style={{maxWidth:"760px",margin:"0 auto"}}>
          <Link to="/patient/dashboard" style={{fontFamily:"'Inter',sans-serif",fontSize:"13px",
            color:"rgba(255,255,255,.6)"}}>← Dashboard</Link>
          <h1 style={{fontSize:"clamp(20px,3vw,28px)",fontWeight:"700",color:"#fff",margin:"6px 0 0"}}>
            💊 My Medicine Orders
          </h1>
        </div>
      </div>

      <div style={{maxWidth:"760px",margin:"0 auto",padding:"28px 24px"}}>
        <button onClick={openForm} disabled={eligible.length===0}
          style={{padding:"11px 22px",borderRadius:"9px",border:"none",
            background:eligible.length===0?"var(--wc-border)":"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",
            color:eligible.length===0?"#94a3b8":"#fff",fontFamily:"'Inter',sans-serif",
            fontWeight:"700",fontSize:"14px",cursor:eligible.length===0?"default":"pointer",
            marginBottom:"22px"}}>
          + Send a Prescription to Pharmacy
        </button>
        {eligible.length === 0 && orders !== null && (
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",color:"#94a3b8",
            marginTop:"-14px",marginBottom:"22px"}}>
            No completed consultations with a prescription available to send right now.
          </p>
        )}

        {showForm && (
          <div style={{position:"fixed",inset:0,background:"rgba(18,59,74,.5)",zIndex:9999,
            display:"flex",alignItems:"center",justifyContent:"center",padding:"20px"}}
            onClick={e=>e.target===e.currentTarget&&setShowForm(false)}>
            <div style={{background:"#fff",borderRadius:"16px",padding:"26px",width:"100%",maxWidth:"460px",
              maxHeight:"90vh",overflowY:"auto"}}>
              <h3 style={{fontSize:"19px",fontWeight:"700",color:"var(--wc-navy)",marginBottom:"16px"}}>
                {detailsOrderId ? "Add Delivery Details" : "Send to Pharmacy"}
              </h3>

              {!detailsOrderId && (
              <>
              <label style={{display:"block",fontFamily:"'Inter',sans-serif",fontSize:"12px",
                fontWeight:"600",color:"#374151",marginBottom:"5px"}} htmlFor="po-appt">Prescription</label>
              <select id="po-appt" className="po-inp" style={{marginBottom:"14px"}}
                value={selectedAppt} onChange={e=>setSelectedAppt(e.target.value)}>
                {eligible.map(a => (
                  <option key={a.id} value={a.id}>
                    {a.doctors?.full_name || "Doctor"} — {new Date(a.appointment_date).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}
                  </option>
                ))}
              </select>

              {pharmacies.length === 0 ? (
                <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",color:"#dc2626",marginBottom:"14px"}}>
                  No pharmacies available right now — please contact support.
                </p>
              ) : (
                <>
                <label style={{display:"block",fontFamily:"'Inter',sans-serif",fontSize:"12px",
                  fontWeight:"600",color:"#374151",marginBottom:"8px"}}>
                  {pharmacies.length === 1 ? "Confirm Pharmacy" : "Choose a Pharmacy"}
                </label>
                {/* Even with a single pharmacy, this is shown as a real
                    selectable card (not just an informational line) —
                    a lone active pharmacy could still be in a
                    different city/area than this patient, so seeing
                    its actual address before confirming lets them
                    catch that and back out, rather than silently
                    auto-assigning an order that could never actually
                    be fulfilled/delivered. */}
                <div style={{display:"flex",flexDirection:"column",gap:"8px",marginBottom:"16px"}}>
                  {pharmacies.map(p => (
                    <button key={p.id} type="button" onClick={()=>setSelectedPharmacy(p.id)}
                      style={{textAlign:"left",padding:"11px 13px",borderRadius:"10px",cursor:"pointer",
                        border: selectedPharmacy===p.id ? "1.5px solid var(--wc-green)" : "1.5px solid var(--wc-border)",
                        background: selectedPharmacy===p.id ? "var(--wc-sage)" : "#fff"}}>
                      <p style={{fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"13.5px",
                        color:"var(--wc-navy)",margin:0}}>
                        {selectedPharmacy===p.id ? "✓ " : ""}{p.name}
                      </p>
                      <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"var(--wc-muted)",margin:"3px 0 0"}}>
                        {[p.address, p.city].filter(Boolean).join(", ") || "Address not listed"}
                        {p.phone ? ` · ${p.phone}` : ""}
                      </p>
                    </button>
                  ))}
                </div>
                </>
              )}
              </>
              )}

              <label style={{display:"block",fontFamily:"'Inter',sans-serif",fontSize:"12px",
                fontWeight:"600",color:"#374151",marginBottom:"5px"}} htmlFor="po-address">Delivery Address *</label>
              <textarea id="po-address" className="po-inp" rows={2} style={{marginBottom:"12px",resize:"vertical"}}
                value={form.delivery_address} onChange={e=>setForm(f=>({...f,delivery_address:e.target.value}))}
                placeholder="Door No., Street, Area, Landmark"/>

              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"10px",marginBottom:"12px"}}>
                <input className="po-inp" value={form.delivery_city}
                  onChange={e=>setForm(f=>({...f,delivery_city:e.target.value}))} placeholder="City"/>
                <input className="po-inp" value={form.delivery_pincode}
                  onChange={e=>setForm(f=>({...f,delivery_pincode:e.target.value}))} placeholder="Pincode"/>
              </div>

              <label style={{display:"block",fontFamily:"'Inter',sans-serif",fontSize:"12px",
                fontWeight:"600",color:"#374151",marginBottom:"5px"}} htmlFor="po-mobile">Contact Mobile *</label>
              <input id="po-mobile" className="po-inp" style={{marginBottom:"16px"}}
                value={form.contact_mobile} onChange={e=>setForm(f=>({...f,contact_mobile:e.target.value}))}
                placeholder="90XXXXXXXX"/>

              {err && <p style={{color:"#dc2626",fontSize:"12.5px",marginBottom:"12px"}}>⚠ {err}</p>}

              <div style={{display:"flex",gap:"10px"}}>
                <button onClick={()=>setShowForm(false)}
                  style={{flex:1,padding:"11px",borderRadius:"9px",border:"1.5px solid var(--wc-border)",
                    background:"var(--wc-warm-white)",fontFamily:"'Inter',sans-serif",fontWeight:"600",
                    fontSize:"13px",color:"var(--wc-muted)",cursor:"pointer"}}>Cancel</button>
                <button onClick={submit} disabled={saving}
                  style={{flex:1,padding:"11px",borderRadius:"9px",border:"none",cursor:saving?"not-allowed":"pointer",
                    background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",color:"#fff",
                    fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"13px",opacity:saving?0.7:1}}>
                  {saving ? "Saving…" : detailsOrderId ? "Save Details →" : "Send Order →"}
                </button>
              </div>
            </div>
          </div>
        )}

        {orders === null ? (
          <div style={{textAlign:"center",padding:"48px 0"}}>
            <div style={{width:"30px",height:"30px",border:"3px solid var(--wc-border)",
              borderTop:"3px solid var(--wc-green)",borderRadius:"50%",
              animation:"spin .8s linear infinite",margin:"0 auto"}}/>
          </div>
        ) : orders.length === 0 ? (
          <div style={{textAlign:"center",padding:"40px 20px",color:"#6b7688",fontFamily:"'Inter',sans-serif"}}>
            No medicine orders yet.
          </div>
        ) : (
          orders.map(o => {
            const meta = STATUS_META[o.status] || STATUS_META.pending;
            return (
              <div key={o.id} className="po-card">
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",
                  flexWrap:"wrap",gap:"8px",marginBottom:"6px"}}>
                  <strong style={{fontFamily:"'Inter',sans-serif",fontSize:"14px",color:"var(--wc-navy)"}}>
                    Order #{o.id.slice(-8).toUpperCase()}
                  </strong>
                  <span style={{background:meta.bg,color:meta.color,fontSize:"11px",fontWeight:"700",
                    padding:"3px 10px",borderRadius:"50px",fontFamily:"'Inter',sans-serif"}}>
                    {meta.label}
                  </span>
                </div>
                <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",color:"var(--wc-muted)",margin:"0 0 4px"}}>
                  📍 {o.delivery_address ? `${o.delivery_address}${o.delivery_city ? `, ${o.delivery_city}` : ""}` : "Delivery details needed"}
                </p>
                {o.pharmacy_name && (
                  <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12px",color:"#7e22ce",margin:"0 0 4px",fontWeight:600}}>
                    💊 {o.pharmacy_name}
                  </p>
                )}
                {o.initiated_by_role && o.initiated_by_role !== "patient" && (
                  <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",color:"#94a3b8",margin:"0 0 4px"}}>
                    Sent by your {o.initiated_by_role === "doctor" ? "doctor" : "WeCare4All admin team"}
                  </p>
                )}
                <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11.5px",color:"#94a3b8",margin:0}}>
                  Placed {new Date(o.created_at).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}
                  {o.total_amount ? <> · <Money amount={o.total_amount}/></> : ""}
                </p>
                {o.needs_delivery_details && (
                  <button onClick={()=>openDetailsForm(o)}
                    style={{marginTop:"10px",marginRight:"8px",padding:"7px 14px",borderRadius:"7px",
                      background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",border:"none",color:"#fff",
                      fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"12px",cursor:"pointer"}}>
                    📍 Add Delivery Details
                  </button>
                )}
                {/* Pay Now — pharmacy orders previously only had COD
                    (marked "paid" manually by staff on delivery). This
                    is the first online payment option for this module,
                    shown once the pharmacy has priced the order
                    (total_amount set) and it isn't paid yet. Razorpay
                    is the primary gateway; manual UPI is the temporary
                    fallback shown instead while GST registration is
                    pending (admin toggle). */}
                {o.status !== "cancelled" && o.payment_status === "pending_verification" && (
                  <p style={{marginTop:"10px",marginBottom:0,fontSize:"12px",color:"#854d0e",fontWeight:600}}>Payment verification pending</p>
                )}
                {o.total_amount > 0 && o.status !== "cancelled" && !["paid","pending_verification"].includes(o.payment_status) && paymentSettings && (
                  paymentSettings.manual_upi_enabled ? (
                    payingOrderId === o.id ? (
                      <div style={{marginTop:"12px"}}>
                        <ManualUpiPayment
                          submitEndpoint={`/pharmacy/orders/${o.id}/submit-payment-proof`}
                          token={token} amount={o.total_amount}
                          onSubmitted={() => { setPayingOrderId(null); fetchAll(); }}
                        />
                      </div>
                    ) : (
                      <button onClick={()=>setPayingOrderId(o.id)}
                        style={{marginTop:"10px",marginRight:"8px",padding:"7px 14px",borderRadius:"7px",
                          background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",border:"none",color:"#fff",
                          fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"12px",cursor:"pointer"}}>
                        💳 Pay Now
                      </button>
                    )
                  ) : (
                    <button onClick={()=>payViaRazorpay(o.id)} disabled={payingRazorpayId === o.id}
                      style={{marginTop:"10px",marginRight:"8px",padding:"7px 14px",borderRadius:"7px",
                        background:"linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",border:"none",color:"#fff",
                        fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"12px",
                        cursor:payingRazorpayId === o.id ? "wait" : "pointer"}}>
                      {payingRazorpayId === o.id ? "Opening…" : "💳 Pay Now"}
                    </button>
                  )
                )}
                {["pending","confirmed"].includes(o.status) && (
                  <button onClick={()=>cancelOrder(o.id)}
                    style={{marginTop:"10px",padding:"7px 14px",borderRadius:"7px",
                      background:"#fef2f2",border:"1px solid #fecaca",color:"#991b1b",
                      fontFamily:"'Inter',sans-serif",fontWeight:"600",fontSize:"12px",cursor:"pointer"}}>
                    Cancel Order
                  </button>
                )}
                {/* New (Aug 2026) — same "eligible" reasoning as the
                    filter above: once delivered, the same prescription
                    is fair game for a fresh order (chronic-condition
                    monthly refills specifically). appointment_id might
                    be missing on very old order records from before it
                    was consistently stored — button just doesn't show
                    rather than opening a form pre-filled with nothing. */}
                {o.status === "delivered" && o.appointment_id && (
                  <button onClick={()=>openReorderForm(o)}
                    style={{marginTop:"10px",padding:"7px 14px",borderRadius:"7px",
                      background:"var(--wc-sage)",border:"1px solid #86efac",color:"var(--wc-green)",
                      fontFamily:"'Inter',sans-serif",fontWeight:"700",fontSize:"12px",cursor:"pointer"}}>
                    🔄 Reorder Same Medicines
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
