import { useEffect } from "react";
import LoseWeight from "../pages/public/LoseWeight";

export default function WeightLossModal({ onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Weight management"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: "fixed", inset: 0, zIndex: 10050, background: "rgba(8,20,32,.65)",
        display: "flex", alignItems: "center", justifyContent: "center", padding: 16,
      }}
    >
      <div style={{
        background: "#fff", borderRadius: 18, width: "100%", maxWidth: 980,
        maxHeight: "92vh", display: "flex", flexDirection: "column",
        overflow: "hidden", boxShadow: "0 24px 70px rgba(0,0,0,.35)",
      }}>
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          gap: 12, padding: "14px 16px", borderBottom: "1px solid #e2e8f0",
          background: "linear-gradient(135deg,var(--wc-navy),var(--wc-navy-mid))",
        }}>
          <h2 style={{ margin: 0, color: "#fff", fontSize: 17, fontFamily: "'Manrope',sans-serif" }}>
            Weight Management
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{
              width: 36, height: 36, borderRadius: 8, border: "none", cursor: "pointer",
              background: "rgba(255,255,255,.16)", color: "#fff", fontSize: 22, lineHeight: 1,
            }}
          >
            ×
          </button>
        </div>
        <div style={{ overflow: "auto", flex: 1 }}>
          <LoseWeight embedded />
        </div>
      </div>
    </div>
  );
}
