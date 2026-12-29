/**
 * Admin Medicine Delivery Orders — view prescriptions, update delivery
 * status, and track the ₹100 delivery fee / COD collection.
 */
import { useEffect, useState } from "react";
import { adminFetch, API, SectionHead } from "./shared";
import { showToast } from "../../../components/Toast";
import { PrescriptionButton } from "./MedicineDeliveryAreas";

const STATUS_META = {
  pending:          { label: "Pending",          bg: "#fef9c3", color: "#854d0e" },
  confirmed:        { label: "Confirmed",        bg: "#dcfce7", color: "#15803d" },
  out_for_delivery: { label: "Out for Delivery", bg: "#fff7ed", color: "#c2410c" },
  delivered:        { label: "Delivered",        bg: "#dbeafe", color: "#1e40af" },
  completed:        { label: "Delivered",        bg: "#dbeafe", color: "#1e40af" },
  cancelled:        { label: "Cancelled",        bg: "#fee2e2", color: "#991b1b" },
};

const STATUS_FLOW = ["pending", "confirmed", "out_for_delivery", "delivered", "cancelled"];

export default function MedicineDeliveryOrders({ token }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [statusCounts, setStatusCounts] = useState({});
  const [savingId, setSavingId] = useState(null);

  const fetchOrders = async (f = filter) => {
    setLoading(true);
    try {
      const res = await adminFetch(
        `${API}/home-healthcare/admin/bookings?status=${f}&medicine_only=true&page_size=200`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      const json = await res.json();
      setOrders(json.bookings || []);
      if (json.status_counts) setStatusCounts(json.status_counts);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchOrders(filter); }, [filter]);

  const updateOrder = async (id, patch) => {
    setSavingId(id);
    try {
      const res = await adminFetch(`${API}/home-healthcare/admin/bookings/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(patch),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(typeof json.detail === "string" ? json.detail : "Couldn't update.", "error");
        return;
      }
      showToast("Updated.", "success");
      fetchOrders(filter);
    } catch {
      showToast("Network error.", "error");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div>
      <SectionHead title="Medicine Delivery Orders" count={statusCounts.all ?? orders.length} />
      <p style={{ fontFamily: "'Inter',sans-serif", fontSize: "13px", color: "var(--wc-muted)", marginBottom: "16px" }}>
        Medicines Delivery requests from Home Healthcare. Open the uploaded prescription, update delivery status, and record the ₹100 delivery fee or cash collected on delivery.
      </p>

      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "18px" }}>
        {["all", ...STATUS_FLOW].map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            style={{
              padding: "8px 16px", borderRadius: "8px", cursor: "pointer",
              border: filter === f ? "1.5px solid var(--wc-green)" : "1.5px solid var(--wc-border)",
              background: filter === f ? "var(--wc-sage)" : "#fff",
              color: filter === f ? "var(--wc-green)" : "var(--wc-muted)",
              fontFamily: "'Inter',sans-serif", fontWeight: "600", fontSize: "12.5px",
            }}>
            {(STATUS_META[f]?.label || "All")} ({statusCounts[f] ?? 0})
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ padding: "40px", textAlign: "center" }}>
          <div style={{ width: "28px", height: "28px", border: "3px solid var(--wc-border)", borderTop: "3px solid var(--wc-green)", borderRadius: "50%", animation: "spin .8s linear infinite", margin: "0 auto" }} />
        </div>
      ) : orders.length === 0 ? (
        <p style={{ fontFamily: "'Inter',sans-serif", color: "#94a3b8", fontSize: "13px" }}>No medicine delivery orders in this filter.</p>
      ) : orders.map((b) => {
        const meta = STATUS_META[b.booking_status] || STATUS_META.pending;
        const fee = Number(b.calculated_price || 100);
        return (
          <div key={b.id} style={{ background: "#fff", border: "1.5px solid var(--wc-border)", borderRadius: "12px", padding: "16px 18px", marginBottom: "12px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "10px" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px", flexWrap: "wrap" }}>
                  <strong style={{ fontFamily: "'Inter',sans-serif", fontSize: "14.5px", color: "var(--wc-navy)" }}>
                    {b.patient_name || "Patient"}
                  </strong>
                  <span style={{ padding: "3px 10px", borderRadius: "50px", fontSize: "10.5px", fontWeight: "700", fontFamily: "'Inter',sans-serif", background: meta.bg, color: meta.color }}>
                    {meta.label}
                  </span>
                  <span style={{ fontSize: "10.5px", fontWeight: "700", fontFamily: "'Inter',sans-serif", color: b.payment_status === "paid" ? "#15803d" : "#b45309" }}>
                    {b.payment_status === "paid" ? "✓ Delivery fee paid" : `Delivery fee: ${b.payment_status || "pending"}`}
                  </span>
                </div>
                <p style={{ fontFamily: "'Inter',sans-serif", fontSize: "13px", color: "#374151", margin: "2px 0" }}>
                  {b.home_healthcare_services?.name || "Medicines Delivery"} — {b.booking_date}{b.time_slot ? `, ${b.time_slot}` : ""}
                </p>
                <p style={{ fontFamily: "'Inter',sans-serif", fontSize: "12px", color: "var(--wc-muted)", margin: "2px 0" }}>
                  📍 {b.visit_address}{b.visit_city ? `, ${b.visit_city}` : ""}
                </p>
                {b.patient_mobile && (
                  <p style={{ fontFamily: "'Inter',sans-serif", fontSize: "12px", color: "var(--wc-muted)", margin: "2px 0" }}>
                    📱 {b.patient_mobile}
                  </p>
                )}
                {(b.delivery_area || b.delivery_pincode) && (
                  <p style={{ fontFamily: "'Inter',sans-serif", fontSize: "12px", color: "#0369a1", margin: "4px 0 0", fontWeight: 600 }}>
                    💊 {[b.delivery_area, b.delivery_pincode].filter(Boolean).join(" — ")}
                  </p>
                )}
                {b.prescription_path && (
                  <div style={{ margin: "6px 0 0" }}><PrescriptionButton token={token} bookingId={b.id} /></div>
                )}
                {b.notes && (
                  <p style={{ fontFamily: "'Inter',sans-serif", fontSize: "12px", color: "#6b7688", margin: "4px 0 0", fontStyle: "italic" }}>
                    "{b.notes}"
                  </p>
                )}
              </div>
              <p style={{ fontFamily: "'Manrope',sans-serif", fontSize: "18px", fontWeight: "700", color: "var(--wc-green)", margin: 0 }}>
                ₹{fee.toLocaleString("en-IN")}
              </p>
            </div>

            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "12px", paddingTop: "12px", borderTop: "1px solid #f1f5f9" }}>
              <select value={STATUS_FLOW.includes(b.booking_status) ? b.booking_status : (b.booking_status === "completed" ? "delivered" : "pending")}
                disabled={savingId === b.id}
                onChange={(e) => updateOrder(b.id, { booking_status: e.target.value })}
                style={{ border: "1.5px solid var(--wc-border)", borderRadius: "7px", padding: "7px 10px", fontFamily: "'Inter',sans-serif", fontSize: "12.5px", color: "#1e293b", background: "#fff", cursor: "pointer" }}>
                {STATUS_FLOW.map((s) => (
                  <option key={s} value={s}>{STATUS_META[s].label}</option>
                ))}
              </select>
              <select value={b.payment_status === "paid" ? "paid" : "pending"}
                disabled={savingId === b.id}
                onChange={(e) => updateOrder(b.id, { payment_status: e.target.value })}
                style={{ border: "1.5px solid var(--wc-border)", borderRadius: "7px", padding: "7px 10px", fontFamily: "'Inter',sans-serif", fontSize: "12.5px", color: "#1e293b", background: "#fff", cursor: "pointer" }}>
                <option value="pending">Delivery fee pending / COD</option>
                <option value="paid">Delivery fee collected</option>
              </select>
            </div>
          </div>
        );
      })}
    </div>
  );
}
