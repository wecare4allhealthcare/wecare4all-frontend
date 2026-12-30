import { useEffect, useState } from "react";
import { API } from "./shared";

export default function AssignedEnquiries({ token }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API}/appointments/doctor/assigned-enquiries`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.detail || "Couldn't load assigned enquiries.");
        setRows(json.enquiries || []);
      } catch (err) {
        setError(err.message || "Couldn't load assigned enquiries.");
        setRows([]);
      }
    })();
  }, [token]);

  if (rows === null) {
    return <p style={{ fontFamily: "'Inter',sans-serif", color: "var(--wc-muted)", padding: "24px 0" }}>Loading assigned enquiries…</p>;
  }
  if (error) {
    return <p role="alert" style={{ fontFamily: "'Inter',sans-serif", color: "#dc2626" }}>{error}</p>;
  }
  if (!rows.length) {
    return <p style={{ fontFamily: "'Inter',sans-serif", color: "var(--wc-muted)", padding: "24px 0" }}>No enquiries assigned to you yet.</p>;
  }

  return (
    <div>
      {rows.map((row) => (
        <div key={row.id} style={{ background: "#fff", border: "1px solid var(--wc-border)", borderRadius: 12, padding: "14px 16px", marginBottom: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
            <strong style={{ fontFamily: "'Inter',sans-serif", color: "var(--wc-navy)" }}>{row.full_name || "Patient enquiry"}</strong>
            <span style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, color: "var(--wc-muted)" }}>
              {row.assigned_at ? new Date(row.assigned_at).toLocaleString("en-IN") : ""}
            </span>
          </div>
          <p style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, color: "var(--wc-muted)", margin: "6px 0" }}>
            {[row.mobile, row.email, row.subject].filter(Boolean).join(" · ")}
          </p>
          <p style={{ fontFamily: "'Inter',sans-serif", fontSize: 13, color: "#374151", margin: 0, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
            {row.message}
          </p>
        </div>
      ))}
    </div>
  );
}
