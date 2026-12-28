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
        position: "fixed", inset: 0, zIndex: 2100, background: "rgba(8,20,32,.65)",
        display: "flex", alignItems: "stretch", justifyContent: "center", padding: 12,
      }}
    >
      <div style={{
        background: "#fff", borderRadius: 18, width: "100%", maxWidth: 980,
        maxHeight: "94vh", overflow: "auto", position: "relative",
        boxShadow: "0 24px 70px rgba(0,0,0,.35)",
      }}>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          style={{
            position: "sticky", top: 10, float: "right", margin: "10px 12px 0 0", zIndex: 2,
            width: 36, height: 36, borderRadius: 8, border: "none", cursor: "pointer",
            background: "rgba(15,23,42,.75)", color: "#fff", fontSize: 22, lineHeight: 1,
          }}
        >
          ×
        </button>
        <LoseWeight embedded />
      </div>
    </div>
  );
}
