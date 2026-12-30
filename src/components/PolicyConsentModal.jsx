/**
 * PolicyConsentModal.jsx — "read the full Privacy Policy, then Agree"
 * (Nov 2026, admin request: visitors do not click the small Privacy Policy
 * link, so instead of a tick-box the full policy now appears in a pop-up
 * when they press Submit).
 *
 * Behaviour (the same pattern most sign-up / terms screens use):
 *  - The full policy is shown in a scrollable box.
 *  - "I Agree & Continue" stays disabled until the visitor has scrolled to
 *    the very end; a progress bar shows how far they have read.
 *  - Agreeing continues the form submission automatically. Cancel returns
 *    to the form and sends nothing.
 *  - Remembered for the rest of the browser tab session so the same person
 *    is not asked again on every form. Bump POLICY_VERSION when the policy
 *    text changes and everyone is asked again.
 *
 * Usage inside a form component:
 *     const { ask, policyModal } = usePolicyConsent();
 *     ...validate...
 *     ask(() => sendTheForm());     // opens the pop-up unless already accepted
 *     ...in JSX:  {policyModal}
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import PrivacyPolicyContent from "./PrivacyPolicyContent";

export const POLICY_VERSION = "30 December 2026 — records";
const KEY = "wc4a_policy_ok";

/** Line to append to a submission as a record that the policy was accepted. */
export const policyAcceptedLine = () =>
  `Privacy Policy (version ${POLICY_VERSION}) read to the end and accepted: YES`;

const CSS = `
.pcm-ov{position:fixed;inset:0;background:rgba(8,20,32,.7);z-index:5000;display:flex;align-items:center;justify-content:center;padding:14px;}
.pcm{background:#fff;border-radius:18px;width:100%;max-width:720px;height:min(88vh,780px);display:flex;flex-direction:column;box-shadow:0 24px 70px rgba(0,0,0,.4);font-family:'Inter',sans-serif;overflow:hidden;}
.pcm *{box-sizing:border-box;}
.pcm-head{padding:18px 22px 12px;border-bottom:1px solid var(--wc-border);flex-shrink:0;}
.pcm-head h2{font-family:'Manrope',sans-serif;font-size:19px;font-weight:800;color:var(--wc-navy);margin:0 0 4px;}
.pcm-head p{font-size:12.5px;color:var(--wc-muted);margin:0;line-height:1.5;}
.pcm-bar{height:5px;background:#e2e8f0;flex-shrink:0;}
.pcm-bar i{display:block;height:100%;background:linear-gradient(90deg,var(--wc-green),#22c55e);transition:width .15s;}
.pcm-body{flex:1;overflow-y:auto;padding:6px 22px 22px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;color:#1e293b;}
.pcm-body a{color:var(--wc-green);}
.pcm-body h2{font-family:'Manrope',sans-serif;font-size:17px;font-weight:700;color:var(--wc-navy);margin:26px 0 8px;}
.pcm-body h3{font-family:'Manrope',sans-serif;font-size:15px;font-weight:700;color:var(--wc-navy);margin:18px 0 6px;}
.pcm-body p,.pcm-body li{font-size:13.5px;line-height:1.8;color:#475569;font-weight:300;}
.pcm-body ul,.pcm-body ol{padding-left:20px;margin:8px 0;}
.pcm-body li{margin-bottom:5px;}
.pcm-body strong{color:#1e293b;font-weight:600;}
.pcm-foot{padding:12px 22px 16px;border-top:1px solid var(--wc-border);flex-shrink:0;background:#fff;}
.pcm-hint{font-size:12.5px;margin:0 0 10px;color:#64748b;text-align:center;}
.pcm-hint.ok{color:#15803d;font-weight:600;}
.pcm-btns{display:flex;gap:10px;}
.pcm-btn{flex:1;border-radius:10px;padding:13px 14px;font-family:'Inter',sans-serif;font-size:14.5px;font-weight:700;cursor:pointer;border:1.5px solid var(--wc-green);}
.pcm-btn.ghost{background:#fff;color:var(--wc-green);flex:0 0 auto;padding:13px 20px;}
.pcm-btn.go{background:linear-gradient(135deg,var(--wc-green),var(--wc-green-dark));color:#fff;}
.pcm-btn.go:disabled{background:#cbd5e1;border-color:#cbd5e1;color:#64748b;cursor:not-allowed;}
@media(max-width:520px){.pcm-ov{padding:0;align-items:flex-end}.pcm{border-radius:18px 18px 0 0;height:92vh;max-width:none}}
`;

export function PolicyConsentModal({ onAgree, onClose }) {
  const bodyRef = useRef(null);
  const [pct, setPct] = useState(0);
  const [atEnd, setAtEnd] = useState(false);

  const check = useCallback(() => {
    const el = bodyRef.current;
    if (!el) return;
    const max = el.scrollHeight - el.clientHeight;
    const p = max <= 0 ? 100 : Math.min(100, Math.round((el.scrollTop / max) * 100));
    setPct(p);
    if (max <= 0 || el.scrollTop >= max - 12) setAtEnd(true);
  }, []);

  useEffect(() => {
    check();
    const t = setTimeout(check, 250); // content / fonts settle
    window.addEventListener("resize", check);
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", check);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [check, onClose]);

  // Links inside the policy open in a new tab so the half-filled form is never lost.
  const onBodyClick = (e) => {
    const a = e.target.closest && e.target.closest("a");
    if (a && a.getAttribute("href")) {
      e.preventDefault();
      window.open(a.getAttribute("href"), "_blank", "noopener");
    }
  };

  return createPortal(
    <div className="pcm-ov" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <style>{CSS}</style>
      <div className="pcm" role="dialog" aria-modal="true" aria-labelledby="pcm-title">
        <div className="pcm-head">
          <h2 id="pcm-title">🔒 Privacy Policy: please read before you continue</h2>
          <p>Version {POLICY_VERSION}. Scroll to the end to unlock the “I Agree & Continue” button.</p>
        </div>
        <div className="pcm-bar" aria-hidden="true"><i style={{ width: `${pct}%` }} /></div>
        <div className="pcm-body" ref={bodyRef} onScroll={check} onClick={onBodyClick} tabIndex={0}>
          <PrivacyPolicyContent />
        </div>
        <div className="pcm-foot">
          <p className={`pcm-hint${atEnd ? " ok" : ""}`}>
            {atEnd ? "✓ You have reached the end of the policy" : `Keep scrolling to read the full policy (${pct}%)`}
          </p>
          <div className="pcm-btns">
            <button type="button" className="pcm-btn ghost" onClick={onClose}>Cancel</button>
            <button type="button" className="pcm-btn go" disabled={!atEnd} onClick={onAgree}>I Agree &amp; Continue</button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

export function usePolicyConsent() {
  const [open, setOpen] = useState(false);
  const pending = useRef(null);

  const ask = useCallback((callback) => {
    let ok = false;
    try { ok = sessionStorage.getItem(KEY) === POLICY_VERSION; } catch { /* storage blocked: always ask */ }
    if (ok) { callback(); return; }
    pending.current = callback;
    setOpen(true);
  }, []);

  const agree = () => {
    try { sessionStorage.setItem(KEY, POLICY_VERSION); } catch { /* ignore */ }
    setOpen(false);
    const cb = pending.current;
    pending.current = null;
    if (cb) cb();
  };
  const cancel = useCallback(() => { setOpen(false); pending.current = null; }, []);

  const policyModal = open ? <PolicyConsentModal onAgree={agree} onClose={cancel} /> : null;
  return { ask, policyModal };
}
