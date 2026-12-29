import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import api from "../../services/api";
import { apiError, busy, formatDate, formatTime, ui } from "./careUtils";

const PAGE_SIZE = 20;
const chip = { fontSize: 11, fontWeight: 700, padding: "2px 9px", borderRadius: 50, background: "#f1f5f9", color: "#475569" };
const smallBtn = {
  padding: "7px 12px", borderRadius: 8, background: "#eff8ff", border: "1.5px solid #93c5fd", color: "var(--wc-teal)",
  fontFamily: "'Inter',sans-serif", fontSize: 12.5, fontWeight: 600, cursor: "pointer",
};

function ReportButtons({ enquiry }) {
  const { t } = useTranslation();
  const [opening, setOpening] = useState(null);
  const [error, setError] = useState("");
  const [fallback, setFallback] = useState(null);

  useEffect(() => {
    if (!fallback) return undefined;
    const id = setTimeout(() => setFallback(null), Math.max(0, (fallback.expires_in - 10) * 1000));
    return () => clearTimeout(id);
  }, [fallback]);

  const open = async (path) => {
    if (opening) return;
    setOpening(path);
    setError("");
    setFallback(null);
    // Open the tab during the click; browsers block popups opened after an await.
    let win = null;
    try {
      win = window.open("", "_blank");
      if (win) win.opener = null;
    } catch { win = null; }
    try {
      const { data } = await api.post(`/second-opinion/enquiries/${enquiry.id}/file-url`, { path });
      let shown = false;
      if (win && !win.closed) {
        try { win.location.replace(data.url); shown = true; } catch { win.close(); }
      }
      if (!shown) setFallback(data);
    } catch (e) {
      if (win) win.close();
      setError(apiError(e, t("appointmentCare.secondOpinion.openFailed", "Couldn't open this report. Please try again.")));
    } finally {
      setOpening(null);
    }
  };

  const files = enquiry.files || [];
  if (!files.length) {
    return <p style={{ ...ui.text, margin: "8px 0 0" }}>{t("appointmentCare.secondOpinion.noFiles", "No reports attached.")}</p>;
  }
  return (
    <div style={{ marginTop: 10 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {files.map((f, i) => (
          <button key={f.path} type="button" onClick={() => open(f.path)} disabled={!!opening}
            style={busy(smallBtn, !!opening)}>
            <span aria-hidden="true">{f.type === "pdf" ? "📄" : "🖼️"} </span>
            {opening === f.path
              ? t("appointmentCare.secondOpinion.opening", "Opening…")
              : t("appointmentCare.secondOpinion.report", "Report {{n}} ({{type}})", { n: i + 1, type: f.type.toUpperCase() })}
          </button>
        ))}
      </div>
      {fallback && (
        <p role="status" style={{ ...ui.notice, margin: "10px 0 0" }}>
          {t("appointmentCare.secondOpinion.blocked", "Your browser blocked the new tab.")}{" "}
          <a href={fallback.url} target="_blank" rel="noopener noreferrer"
            style={{ color: "inherit", fontWeight: 700, textDecoration: "underline" }}>
            {t("appointmentCare.secondOpinion.openHere", "Open the report")}
          </a>
        </p>
      )}
      {error && <p role="alert" style={ui.error}>{error}</p>}
    </div>
  );
}

export default function SecondOpinionList({ role, onTotal }) {
  const { t } = useTranslation();
  const isAdmin = role === "admin";
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const r = isAdmin
        ? await api.get("/second-opinion/admin/enquiries", { params: { page, page_size: PAGE_SIZE } })
        : await api.get("/second-opinion/doctor/enquiries");
      setData(r.data);
      onTotal?.(r.data.total ?? r.data.count ?? 0);
    } catch (e) {
      setError(apiError(e, t("appointmentCare.secondOpinion.loadFailed", "Couldn't load second opinion requests.")));
    } finally {
      setLoading(false);
    }
  }, [isAdmin, page, onTotal, t]);

  useEffect(() => { load(); }, [load]);

  const rows = data?.enquiries || [];
  const pages = Math.max(1, Math.ceil((data?.total || 0) / PAGE_SIZE));

  return (
    <div style={{ fontFamily: "'Inter',sans-serif" }}>
      <p style={ui.text}>
        {isAdmin
          ? t("appointmentCare.secondOpinion.adminHint", "Doctors only see requests linked to a paid, active or completed appointment. Report links expire after 5 minutes.")
          : t("appointmentCare.secondOpinion.doctorHint", "Paid second opinion consultations assigned to you. Report links expire after 5 minutes.")}
      </p>
      {loading ? (
        <p role="status" style={{ ...ui.text, textAlign: "center", padding: "40px 0" }}>{t("appointmentCare.loading", "Loading…")}</p>
      ) : error ? (
        <div style={{ textAlign: "center", padding: "30px 0" }}>
          <p role="alert" style={{ ...ui.error, marginBottom: 10 }}>{error}</p>
          <button type="button" style={smallBtn} onClick={load}>{t("appointmentCare.retry", "Try again")}</button>
        </div>
      ) : rows.length === 0 ? (
        <p style={{ ...ui.text, textAlign: "center", padding: "40px 0" }}>
          {t("appointmentCare.secondOpinion.empty", "No second opinion requests yet.")}
        </p>
      ) : rows.map((e) => {
        const a = e.appointment;
        return (
          <article key={e.id} style={{ background: "#fff", border: "1px solid var(--wc-border)", borderRadius: 12, padding: "14px 16px", marginBottom: 10 }}>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 6 }}>
              <strong style={{ fontSize: 14, color: "var(--wc-navy)" }}>{e.full_name}</strong>
              {e.mobile_verified && (
                <span style={{ ...chip, background: "#dcfce7", color: "#15803d" }}>
                  {t("appointmentCare.secondOpinion.verified", "Mobile verified")}
                </span>
              )}
              {a ? (
                <>
                  <span style={chip}>{t(`patientDashboard.status.${a.status}`, a.status)}</span>
                  {isAdmin && a.payment_status && (
                    <span style={chip}>{t("appointmentCare.secondOpinion.payment", "Payment: {{status}}", { status: a.payment_status.replace(/_/g, " ") })}</span>
                  )}
                </>
              ) : (
                <span style={chip}>{t("appointmentCare.secondOpinion.quick", "Quick enquiry")}</span>
              )}
              <span style={{ fontSize: 12, color: "var(--wc-muted)", marginLeft: "auto" }}>{formatDate(e.created_at)}</span>
            </div>
            <p style={{ ...ui.text, fontSize: 12.5, margin: "0 0 6px", overflowWrap: "anywhere" }}>
              {[e.mobile, e.email, e.city].filter(Boolean).join(" · ")}
            </p>
            {(a || (isAdmin && e.doctor_name)) && (
              <p style={{ ...ui.text, fontSize: 12.5, margin: "0 0 6px" }}>
                {[isAdmin && e.doctor_name,
                  a && `${t("appointmentCare.secondOpinion.appointment", "Appointment")}: ${formatDate(a.appointment_date)} ${formatTime(a.appointment_time)}`,
                ].filter(Boolean).join(" · ")}
              </p>
            )}
            {e.concern && (
              <p style={{ fontSize: 13, color: "#374151", margin: 0, lineHeight: 1.6, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{e.concern}</p>
            )}
            <ReportButtons enquiry={e} />
          </article>
        );
      })}
      {isAdmin && pages > 1 && (
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 10, marginTop: 14, fontSize: 12.5 }}>
          <button type="button" style={busy(smallBtn, page <= 1 || loading)} disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}>
            {t("appointmentCare.prev", "Previous")}
          </button>
          <span>{t("appointmentCare.pageOf", "Page {{page}} of {{pages}}", { page, pages })}</span>
          <button type="button" style={busy(smallBtn, page >= pages || loading)} disabled={page >= pages || loading} onClick={() => setPage((p) => p + 1)}>
            {t("appointmentCare.next", "Next")}
          </button>
        </div>
      )}
    </div>
  );
}
