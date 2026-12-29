import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { PaginationBar, SectionHead, Spinner } from "./shared";
import { showToast } from "../../../components/Toast";
import { canJoinVideo, formatSlot, paymentLabel, physioRequest, rupees, sessionLabel } from "../../../utils/physiotherapy";

const STATUS = ["", "pending", "approved", "completed", "cancelled", "rejected"];
const PAY = ["", "pending", "pending_verification", "paid", "refund_pending", "refunded"];
const ACTIONS = { pending: [["approved", "Approve"], ["rejected", "Reject"]], approved: [["completed", "Complete"], ["cancelled", "Cancel"]] };
const btn = { padding: "7px 12px", borderRadius: 8, border: "none", fontFamily: "inherit", fontSize: 12, fontWeight: 700, cursor: "pointer" };

export default function PhysiotherapyBookings() {
  const { t } = useTranslation();
  const [filters, setFilters] = useState({ status: "", payment_status: "" });
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [totalPages, setTotalPages] = useState(1);
  const [busyId, setBusyId] = useState(null);

  const load = async (p = page) => {
    try {
      const q = new URLSearchParams({ page: String(p), page_size: "20" });
      if (filters.status) q.set("status", filters.status);
      if (filters.payment_status) q.set("payment_status", filters.payment_status);
      const json = await physioRequest(`/admin/bookings?${q}`);
      setData(json.bookings || []);
      setTotalPages(Math.max(1, Math.ceil((json.total || 0) / 20)));
    } catch (err) {
      showToast(err.message, "error");
      setData([]);
    }
  };
  useEffect(() => { setPage(1); load(1); }, [filters]); // eslint-disable-line react-hooks/exhaustive-deps

  const act = async (b, action, note) => {
    setBusyId(b.id);
    try {
      if (action === "verify" || action === "reject-utr") {
        await physioRequest(`/admin/bookings/${b.id}/verify-utr`, { method: "PUT", body: { approve: action === "verify", admin_note: note || null } });
      } else if (action === "refund") {
        await physioRequest(`/admin/bookings/${b.id}/mark-refunded`, { method: "PUT" });
      } else if (action === "payout") {
        const payout_reference = window.prompt("Payout reference (optional)");
        if (payout_reference === null) return;
        await physioRequest("/admin/payouts", { method: "POST", body: { booking_id: b.id, payout_reference, mark_paid: true } });
      } else {
        await physioRequest(`/admin/bookings/${b.id}/status`, { method: "PUT", body: { status: action } });
      }
      showToast("Updated", "success");
      await load(page);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <SectionHead title="Physiotherapy Bookings" count={data?.length ?? 0} />
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
        {[["status", "All statuses", STATUS], ["payment_status", "All payments", PAY]].map(([key, label, options]) => (
          <select key={key} className="ad-inp" style={{ width: "auto" }} value={filters[key]}
            onChange={(e) => setFilters((f) => ({ ...f, [key]: e.target.value }))}>
            {options.map((o) => <option key={o || "all"} value={o}>{o ? o.replaceAll("_", " ") : label}</option>)}
          </select>
        ))}
      </div>
      {data === null ? <Spinner /> : data.length === 0 ? <p style={{ color: "var(--wc-muted)", fontSize: 13 }}>No physiotherapy bookings found.</p> : data.map((b) => (
        <div key={b.id} className="data-row" style={{ marginBottom: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
            <div>
              <strong style={{ color: "var(--wc-navy)" }}>{b.patient?.full_name || "Patient"}</strong>
              <span style={{ color: "var(--wc-muted)" }}> with </span>
              <strong style={{ color: "var(--wc-navy)" }}>{b.physiotherapist?.full_name || "Physiotherapist"}</strong>
              <p style={{ margin: "5px 0", fontSize: 12, color: "var(--wc-muted)" }}>
                {sessionLabel(b.session_type)} · {formatSlot(b)} · {rupees(b.payment_amount)}
              </p>
              <p style={{ margin: 0, fontSize: 12 }}>
                <span className="badge" style={{ background: "#f1f5f9" }}>{b.status}</span>{" "}
                <span className="badge" style={{ background: b.payment_status === "paid" ? "#dcfce7" : "#eff8ff", color: "var(--wc-navy)" }}>
                  {paymentLabel(b, t)}
                </span>
                {b.utr_number && <span style={{ marginLeft: 8, color: "var(--wc-muted)" }}>UTR: {b.utr_number}</span>}
              </p>
              {b.patient_address && <p style={{ margin: "5px 0 0", fontSize: 12, color: "var(--wc-muted)" }}>📍 {b.patient_address}</p>}
              {b.notes && <p style={{ margin: "5px 0 0", fontSize: 12 }}>{b.notes}</p>}
              {b.payout && <p style={{ margin: "5px 0 0", fontSize: 12, color: "var(--wc-muted)" }}>Payout {b.payout.status}: {rupees(b.payout.payout_amount)}</p>}
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "flex-start" }}>
              {(ACTIONS[b.status] || []).map(([action, label]) => (
                <button key={action} style={{ ...btn, background: action === "approved" || action === "completed" ? "var(--wc-green)" : "#fff",
                  color: action === "approved" || action === "completed" ? "#fff" : "#991b1b", border: "1px solid var(--wc-border)",
                  opacity: busyId === b.id ? 0.6 : 1 }} disabled={busyId === b.id} onClick={() => act(b, action)}>{label}</button>
              ))}
              {b.payment_status === "pending_verification" && (
                <>
                  <button style={{ ...btn, background: "var(--wc-teal)", color: "#fff" }} disabled={busyId === b.id} onClick={() => act(b, "verify")}>Verify UTR</button>
                  <button style={{ ...btn, background: "#fff", border: "1px solid #fecaca", color: "#991b1b" }} disabled={busyId === b.id}
                    onClick={() => {
                      const note = window.prompt("Reason for the patient (optional)");
                      if (note !== null) act(b, "reject-utr", note);
                    }}>Reject UTR</button>
                </>
              )}
              {b.payment_status === "refund_pending" && <button style={{ ...btn, background: "#fff", border: "1px solid var(--wc-border)" }} disabled={busyId === b.id} onClick={() => act(b, "refund")}>Mark refunded</button>}
              {b.status === "completed" && b.payment_status === "paid" && b.payout?.status !== "paid" && (
                <button style={{ ...btn, background: "#fff", border: "1px solid var(--wc-border)", color: "var(--wc-navy)" }} disabled={busyId === b.id} onClick={() => act(b, "payout")}>Record payout</button>
              )}
              {canJoinVideo(b) && <Link style={{ ...btn, background: "var(--wc-navy)", color: "#fff", textDecoration: "none" }} to={`/physiotherapy/video/${b.id}`}>🎥 Join</Link>}
            </div>
          </div>
        </div>
      ))}
      <PaginationBar page={page} totalPages={totalPages} loading={data === null}
        onPrev={() => { const p = page - 1; setPage(p); load(p); }}
        onNext={() => { const p = page + 1; setPage(p); load(p); }} />
    </div>
  );
}
