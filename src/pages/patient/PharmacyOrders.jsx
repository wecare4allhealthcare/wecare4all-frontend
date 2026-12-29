/**
 * Patient Medicine Orders — tracks Medicines Delivery requests placed
 * from Home Healthcare. Replaces the old partner-pharmacy order page.
 */
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { showToast } from "../../components/Toast";
import { Money } from "../../utils/currency";

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

const G = `
.po{font-family:'Inter',sans-serif;color:#1e293b;background:#f0f6fc;min-height:100vh;}
.po *{box-sizing:border-box;} .po a{text-decoration:none;}
.po h1,.po h2{font-family:'Manrope',sans-serif;}
@keyframes spin{to{transform:rotate(360deg)}}
.po-card{background:#fff;border:1px solid var(--wc-border);border-radius:14px;padding:16px 18px;margin-bottom:12px;}
`;

const STATUS_META = {
  pending:          { label: "Pending",          bg: "#fef9c3", color: "#854d0e" },
  confirmed:        { label: "Confirmed",        bg: "#dcfce7", color: "#15803d" },
  out_for_delivery: { label: "Out for Delivery", bg: "#fff7ed", color: "#c2410c" },
  delivered:        { label: "Delivered",        bg: "#dbeafe", color: "#1e40af" },
  completed:        { label: "Delivered",        bg: "#dbeafe", color: "#1e40af" },
  cancelled:        { label: "Cancelled",        bg: "#fee2e2", color: "#991b1b" },
};

export default function PharmacyOrders() {
  const token = typeof window !== "undefined" ? localStorage.getItem("wc4a_token") : null;
  const [orders, setOrders] = useState(null);

  const fetchOrders = async () => {
    try {
      const res = await fetch(`${API}/home-healthcare/medicine-orders/my`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      setOrders(json.orders || json.bookings || []);
    } catch {
      setOrders([]);
    }
  };

  useEffect(() => {
    document.title = "Medicine Orders — We Care 4 'all'";
    fetchOrders();
  }, []);

  const cancelOrder = async (id) => {
    if (!window.confirm("Cancel this medicines delivery order?")) return;
    try {
      const res = await fetch(`${API}/home-healthcare/bookings/${id}/cancel`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(typeof json.detail === "string" ? json.detail : "Couldn't cancel this order.", "error");
        return;
      }
      showToast("Order cancelled.", "success");
      fetchOrders();
    } catch {
      showToast("Couldn't cancel this order.", "error");
    }
  };

  return (
    <div className="po">
      <style>{G}</style>
      <div style={{ background: "linear-gradient(135deg,var(--wc-navy),var(--wc-navy-mid))", padding: "20px 16px 24px" }}>
        <div style={{ maxWidth: "720px", margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
          <div>
            <p style={{ fontFamily: "'Inter',sans-serif", fontSize: "11px", color: "rgba(255,255,255,.5)", marginBottom: "3px", textTransform: "uppercase", letterSpacing: "1px" }}>
              Patient Portal
            </p>
            <h1 style={{ fontSize: "clamp(18px,3vw,26px)", fontWeight: "700", color: "#fff", margin: 0 }}>Medicine Orders</h1>
            <p style={{ fontFamily: "'Inter',sans-serif", fontSize: "13px", color: "rgba(255,255,255,.7)", margin: "6px 0 0" }}>
              Delivery inside Chennai • Delivery charge: ₹100
            </p>
          </div>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <Link to="/home-healthcare" style={{ padding: "9px 16px", borderRadius: "8px", background: "linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))", color: "#fff", fontFamily: "'Inter',sans-serif", fontWeight: "600", fontSize: "13px" }}>
              Book Medicines Delivery
            </Link>
            <Link to="/patient/dashboard" style={{ padding: "9px 16px", borderRadius: "8px", background: "rgba(255,255,255,.12)", border: "1px solid rgba(255,255,255,.22)", color: "#fff", fontFamily: "'Inter',sans-serif", fontWeight: "500", fontSize: "13px" }}>
              ← Dashboard
            </Link>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: "720px", margin: "0 auto", padding: "20px 14px 40px" }}>
        {orders === null ? (
          <div style={{ textAlign: "center", padding: "60px 0" }}>
            <div style={{ width: "32px", height: "32px", border: "3px solid var(--wc-border)", borderTop: "3px solid var(--wc-green)", borderRadius: "50%", animation: "spin .8s linear infinite", margin: "0 auto" }} />
          </div>
        ) : orders.length === 0 ? (
          <div style={{ textAlign: "center", padding: "60px 20px", background: "#fff", borderRadius: "16px", border: "1px solid var(--wc-border)" }}>
            <div style={{ fontSize: "44px", marginBottom: "14px" }}>💊</div>
            <h3 style={{ fontSize: "20px", fontWeight: "700", color: "var(--wc-navy)", marginBottom: "8px" }}>No medicine orders yet</h3>
            <p style={{ fontFamily: "'Inter',sans-serif", fontSize: "14px", color: "var(--wc-muted)", marginBottom: "20px" }}>
              Open Home Healthcare, choose Medicines Delivery, and submit your prescription.
            </p>
            <Link to="/home-healthcare" style={{ padding: "12px 24px", borderRadius: "9px", background: "linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))", color: "#fff", fontFamily: "'Inter',sans-serif", fontWeight: "600", fontSize: "14px" }}>
              Go to Home Healthcare
            </Link>
          </div>
        ) : orders.map((b) => {
          const meta = STATUS_META[b.booking_status] || STATUS_META.pending;
          const canCancel = ["pending", "confirmed"].includes(b.booking_status);
          return (
            <div key={b.id} className="po-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "10px", flexWrap: "wrap" }}>
                <div>
                  <h3 style={{ fontFamily: "'Inter',sans-serif", fontSize: "15px", fontWeight: "700", color: "var(--wc-navy)", margin: "0 0 4px" }}>
                    {b.home_healthcare_services?.name || "Medicines Delivery"}
                  </h3>
                  <p style={{ fontFamily: "'Inter',sans-serif", fontSize: "12px", color: "var(--wc-muted)", margin: 0 }}>
                    #{(b.id || "").slice(-8).toUpperCase()} · {b.booking_date}
                    {b.time_slot ? ` · ${b.time_slot}` : ""}
                  </p>
                </div>
                <span style={{ background: meta.bg, color: meta.color, fontSize: "11px", fontWeight: "700", padding: "3px 10px", borderRadius: "50px", fontFamily: "'Inter',sans-serif" }}>
                  {meta.label}
                </span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(150px,100%),1fr))", gap: "6px", padding: "10px", background: "var(--wc-warm-white)", borderRadius: "8px", margin: "12px 0" }}>
                <div>
                  <p style={{ fontFamily: "'Inter',sans-serif", fontSize: "10px", color: "#6b7688", margin: "0 0 1px" }}>📍 Address</p>
                  <p style={{ fontFamily: "'Inter',sans-serif", fontSize: "12px", fontWeight: "600", color: "#374151", margin: 0 }}>{b.visit_address || "—"}</p>
                </div>
                <div>
                  <p style={{ fontFamily: "'Inter',sans-serif", fontSize: "10px", color: "#6b7688", margin: "0 0 1px" }}>🗺️ Area / Pincode</p>
                  <p style={{ fontFamily: "'Inter',sans-serif", fontSize: "12px", fontWeight: "600", color: "#374151", margin: 0 }}>
                    {[b.delivery_area, b.delivery_pincode].filter(Boolean).join(" — ") || "—"}
                  </p>
                </div>
                <div>
                  <p style={{ fontFamily: "'Inter',sans-serif", fontSize: "10px", color: "#6b7688", margin: "0 0 1px" }}>💰 Delivery charge</p>
                  <p style={{ fontFamily: "'Inter',sans-serif", fontSize: "12px", fontWeight: "600", color: "#374151", margin: 0 }}>
                    {b.calculated_price != null ? <Money amount={parseFloat(b.calculated_price)} /> : "₹100"}
                  </p>
                </div>
                <div>
                  <p style={{ fontFamily: "'Inter',sans-serif", fontSize: "10px", color: "#6b7688", margin: "0 0 1px" }}>💳 Payment</p>
                  <p style={{ fontFamily: "'Inter',sans-serif", fontSize: "12px", fontWeight: "600", color: b.payment_status === "paid" ? "#15803d" : "#b45309", margin: 0 }}>
                    {b.payment_status === "paid" ? "Paid" : (b.payment_status || "pending")}
                  </p>
                </div>
              </div>
              {b.prescription_path && (
                <p style={{ fontFamily: "'Inter',sans-serif", fontSize: "12px", color: "#0369a1", margin: "0 0 8px", fontWeight: 600 }}>
                  📄 Prescription uploaded
                </p>
              )}
              {b.notes && (
                <p style={{ fontFamily: "'Inter',sans-serif", fontSize: "12px", color: "var(--wc-muted)", fontStyle: "italic", margin: "0 0 10px" }}>
                  "{b.notes}"
                </p>
              )}
              {canCancel && (
                <button onClick={() => cancelOrder(b.id)} style={{ padding: "8px 16px", borderRadius: "8px", border: "1.5px solid #fecaca", background: "#fff", color: "#dc2626", fontFamily: "'Inter',sans-serif", fontWeight: "600", fontSize: "12px", cursor: "pointer" }}>
                  Cancel order
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
