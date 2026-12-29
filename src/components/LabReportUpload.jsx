/**
 * LabReportUpload.jsx — picks and uploads a private lab report.
 * `onUploaded` runs after a successful upload, so dashboards can move
 * the booking to report_ready through their usual status endpoint.
 */
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import LabReportButton from "./LabReportButton";
import { LAB_REPORT_ACCEPT, LAB_REPORT_MAX_BYTES, LAB_REPORT_TYPES, isWebUrl, uploadLabReport } from "../utils/labReports";

export default function LabReportUpload({ booking, token, marksReady, onUploaded, onPendingChange, disabled }) {
  const { t } = useTranslation();
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const inputId = `report-${booking.id}`;
  const exists = booking.has_report || isWebUrl(booking.report_url);
  const actionLabel = marksReady
    ? t("labReport.uploadAndMarkReady", "Upload & Mark Report Ready")
    : t("labReport.upload", "Upload report");

  // A selection is dropped whenever this control unmounts.
  useEffect(() => () => { if (onPendingChange) onPendingChange(false); }, [onPendingChange]);

  const choose = (next) => {
    setFile(next);
    if (!next && inputRef.current) inputRef.current.value = "";
    if (onPendingChange) onPendingChange(!!next);
  };

  const onChange = (e) => {
    const picked = e.target.files?.[0] || null;
    setError("");
    setDone(false);
    if (picked && !LAB_REPORT_TYPES.includes(picked.type)) {
      choose(null);
      setError(t("labReport.typeError", "Only PDF, JPG, or PNG files are allowed."));
      return;
    }
    if (picked && picked.size > LAB_REPORT_MAX_BYTES) {
      choose(null);
      setError(t("labReport.sizeError", "File must be 10MB or smaller."));
      return;
    }
    choose(picked);
  };

  const submit = async () => {
    if (!file || uploading) return;
    setUploading(true);
    setError("");
    try {
      const result = await uploadLabReport(booking.id, file, token);
      choose(null);
      setDone(true);
      if (onUploaded) await onUploaded(result);
    } catch (err) {
      setError(err.message && !(err instanceof TypeError)
        ? err.message
        : t("labReport.uploadError", "Couldn't upload the report. Please try again."));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={{ fontFamily: "'Inter',sans-serif" }}>
      {exists && (
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 8 }}>
          {booking.report_filename && (
            <span style={{ fontSize: 12.5, color: "var(--wc-muted)", overflowWrap: "anywhere" }}>📄 {booking.report_filename}</span>
          )}
          <LabReportButton bookingId={booking.id} hasReport={booking.has_report} legacyUrl={booking.report_url} token={token} />
        </div>
      )}
      <label htmlFor={inputId} style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#374151", marginBottom: 4 }}>
        {exists ? t("labReport.replaceLabel", "Replace report file") : t("labReport.uploadLabel", "Upload report file")}
        {" "}
        <span style={{ fontWeight: 400, color: "var(--wc-muted)" }}>
          {t("labReport.hint", "(PDF, JPG or PNG, up to 10MB)")}
        </span>
      </label>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <input ref={inputRef} id={inputId} type="file" accept={LAB_REPORT_ACCEPT} onChange={onChange}
          disabled={uploading || disabled}
          style={{ maxWidth: "100%", border: "1.5px solid var(--wc-border)", borderRadius: 8, padding: "7px 10px",
            fontFamily: "inherit", fontSize: 12.5, color: "#1e293b", background: "var(--wc-warm-white)" }} />
        {file && (
          <>
            <button type="button" onClick={submit} disabled={uploading || disabled}
              style={{ padding: "9px 16px", borderRadius: 8, border: "none", color: "#fff", fontWeight: 700, fontSize: 12.5,
                background: "linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",
                cursor: uploading ? "wait" : "pointer" }}>
              {uploading ? t("labReport.uploading", "Uploading…") : actionLabel}
            </button>
            <button type="button" onClick={() => { choose(null); setError(""); }} disabled={uploading}
              style={{ padding: "8px 12px", borderRadius: 8, border: "1.5px solid var(--wc-border)", background: "#fff",
                fontSize: 12.5, cursor: "pointer" }}>
              {t("labReport.cancel", "Cancel")}
            </button>
          </>
        )}
      </div>
      {done && <p role="status" style={{ margin: "6px 0 0", fontSize: 12, color: "#15803d" }}>{t("labReport.uploaded", "Report uploaded.")}</p>}
      {error && <p role="alert" style={{ margin: "6px 0 0", fontSize: 12, color: "#dc2626" }}>{error}</p>}
    </div>
  );
}
