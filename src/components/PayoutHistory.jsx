export default function PayoutHistory({ items, loading, error, emptyLabel = "No completed sessions with payouts yet." }) {
  if (loading) {
    return <p style={{ fontFamily: "'Inter',sans-serif", color: "var(--wc-muted)", padding: "24px 0" }}>Loading payout history…</p>;
  }
  if (error) {
    return <p role="alert" style={{ fontFamily: "'Inter',sans-serif", color: "#dc2626" }}>{error}</p>;
  }
  if (!items?.length) {
    return <p style={{ fontFamily: "'Inter',sans-serif", color: "var(--wc-muted)", padding: "24px 0" }}>{emptyLabel}</p>;
  }

  const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
  const statusStyle = (status) => {
    const paid = String(status || "").toLowerCase() === "paid";
    return {
      display: "inline-block",
      padding: "3px 10px",
      borderRadius: 999,
      fontSize: 12,
      fontWeight: 700,
      textTransform: "capitalize",
      background: paid ? "#dcfce7" : "#fef9c3",
      color: paid ? "#15803d" : "#854d0e",
    };
  };

  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", background: "#fff", border: "1px solid var(--wc-border)", borderRadius: 12 }}>
        <thead>
          <tr style={{ background: "#f8fafc", textAlign: "left" }}>
            {["Session", "Fee", "Platform commission", "Net payable", "Payout status"].map((h) => (
              <th key={h} style={{ padding: "12px 14px", fontFamily: "'Inter',sans-serif", fontSize: 12, color: "var(--wc-muted)", fontWeight: 700 }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((row) => (
            <tr key={row.id} style={{ borderTop: "1px solid var(--wc-border)" }}>
              <td style={{ padding: "12px 14px", fontFamily: "'Inter',sans-serif", fontSize: 13, color: "var(--wc-navy)" }}>
                <strong>{row.patient_name || "Completed session"}</strong>
                <div style={{ color: "var(--wc-muted)", fontSize: 12, marginTop: 3 }}>
                  {[row.appointment_date || row.session_date, row.appointment_type || row.session_type]
                    .filter(Boolean)
                    .join(" · ")}
                </div>
              </td>
              <td style={{ padding: "12px 14px", fontFamily: "'Inter',sans-serif", fontSize: 13 }}>{money(row.fee ?? row.gross_amount)}</td>
              <td style={{ padding: "12px 14px", fontFamily: "'Inter',sans-serif", fontSize: 13 }}>{money(row.platform_commission ?? row.platform_fee)}</td>
              <td style={{ padding: "12px 14px", fontFamily: "'Inter',sans-serif", fontSize: 13, fontWeight: 700 }}>{money(row.net_payable ?? row.payout_amount)}</td>
              <td style={{ padding: "12px 14px" }}>
                <span style={statusStyle(row.payout_status || row.status)}>{row.payout_status || row.status || "pending"}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
