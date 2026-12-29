/**
 * LabReportButton.jsx — opens a lab booking's report.
 * Fetches a short-lived signed URL on click. The new tab is opened
 * synchronously inside the click handler so popup blockers allow it;
 * if the browser still refuses, an ordinary link is shown instead.
 */
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { fetchLabReportUrl, isWebUrl } from "../utils/labReports";

const LINK_STYLE = { fontSize: 12, color: "#7c3aed", fontWeight: 700, textDecoration: "none" };

export default function LabReportButton({ bookingId, hasReport, legacyUrl, token, label, style }) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fallback, setFallback] = useState(null);

  // Drop the fallback link before its signed URL expires.
  useEffect(() => {
    if (!fallback?.expiresIn) return undefined;
    const id = setTimeout(() => setFallback(null), Math.max(0, fallback.expiresIn - 15) * 1000);
    return () => clearTimeout(id);
  }, [fallback]);

  const text = label || t("labReport.view", "View report");
  const linkStyle = { ...LINK_STYLE, ...style };

  if (!hasReport) {
    if (!isWebUrl(legacyUrl)) return null;
    return <a href={legacyUrl} target="_blank" rel="noopener noreferrer" style={linkStyle}>{text}</a>;
  }

  const open = async () => {
    if (loading) return;
    setLoading(true);
    setError("");
    setFallback(null);

    let tab = null;
    try {
      tab = window.open("", "_blank");
      if (tab) tab.opener = null;
    } catch { tab = null; }

    try {
      const { url, expires_in: expiresIn } = await fetchLabReportUrl(bookingId, token);
      if (tab && !tab.closed) tab.location.replace(url);
      else setFallback({ url, expiresIn });
    } catch (err) {
      if (tab) tab.close();
      setError(err.message && !(err instanceof TypeError)
        ? err.message
        : t("labReport.openError", "Couldn't open the report. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  if (fallback) {
    return (
      <a href={fallback.url} target="_blank" rel="noopener noreferrer" style={linkStyle}
        onClick={() => setTimeout(() => setFallback(null), 0)}>
        {t("labReport.openNow", "Open report now")}
      </a>
    );
  }

  return (
    <>
      <button type="button" onClick={open} disabled={loading} aria-busy={loading}
        style={{ background: "none", border: "none", padding: 0, fontFamily: "inherit",
          cursor: loading ? "wait" : "pointer", ...linkStyle }}>
        {loading ? t("labReport.opening", "Opening…") : text}
      </button>
      {error && (
        <span role="alert" style={{ display: "block", maxWidth: 220, marginTop: 4, fontSize: 11.5, color: "#dc2626" }}>
          {error}
        </span>
      )}
    </>
  );
}
