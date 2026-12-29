import { useCallback, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { useModalA11y } from "../../hooks/useModalA11y";

const CSS = `
.care-overlay{position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:2000;display:flex;align-items:flex-end;justify-content:center;}
.care-box{background:#fff;width:100%;border-radius:18px 18px 0 0;padding:20px;max-height:90vh;max-height:90dvh;overflow-y:auto;
  font-family:'Inter',sans-serif;color:#1e293b;box-sizing:border-box;}
.care-box *{box-sizing:border-box;}
.care-box :focus-visible{outline:2px solid var(--wc-teal);outline-offset:2px;}
@media(min-width:640px){.care-overlay{align-items:center;padding:16px;}.care-box{border-radius:16px;padding:22px;}}
`;

export default function CareModal({ title, subtitle, onClose, locked = false, maxWidth = 500, children }) {
  const { t } = useTranslation();
  const boxRef = useRef(null);
  const titleId = useId();
  // useModalA11y keeps the first handler it receives, so read through a ref.
  const latest = useRef({ onClose, locked });
  latest.current = { onClose, locked };
  const close = useCallback(() => {
    if (!latest.current.locked) latest.current.onClose();
  }, []);
  useModalA11y(boxRef, close);

  return createPortal(
    <div className="care-overlay" onClick={(e) => e.target === e.currentTarget && close()}>
      <style>{CSS}</style>
      <div ref={boxRef} className="care-box" role="dialog" aria-modal="true" aria-labelledby={titleId}
        style={{ maxWidth }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 14 }}>
          <div style={{ minWidth: 0 }}>
            <h2 id={titleId} style={{ fontFamily: "'Manrope',sans-serif", fontSize: 19, fontWeight: 700, color: "var(--wc-navy)", margin: 0 }}>
              {title}
            </h2>
            {subtitle && <p style={{ fontSize: 13, color: "var(--wc-muted)", margin: "4px 0 0" }}>{subtitle}</p>}
          </div>
          <button type="button" onClick={close} aria-label={t("appointmentCare.close", "Close")}
            style={{ background: "#f1f5f9", border: "none", width: 34, height: 34, borderRadius: 8, cursor: "pointer", fontSize: 18, flexShrink: 0 }}>
            <span aria-hidden="true">×</span>
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
