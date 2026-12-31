/**
 * LoginRoleModal.jsx — first step after clicking Register / Login.
 *
 * Admin request: doctors should not have to open /login, scroll down,
 * and switch a tab before they can sign in. The navbar button now opens
 * this popup so the person identifies as Patient, Doctor / Physiotherapist,
 * or Corporate, then lands on the matching login page.
 */
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useModalA11y } from "../hooks/useModalA11y";

const TEAL = "#123B4A";
const EMERALD = "#5B9E32";

function ChoiceButton({ icon, title, desc, onClick }) {
  return (
    <button type="button" onClick={onClick} className="lrm-choice">
      <span className="lrm-ic" aria-hidden="true">{icon}</span>
      <span style={{ minWidth:0, textAlign:"left" }}>
        <span className="lrm-title">{title}</span>
        {desc ? <span className="lrm-desc">{desc}</span> : null}
      </span>
      <span className="lrm-arrow" aria-hidden="true">→</span>
    </button>
  );
}

export default function LoginRoleModal({ show, onClose }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const boxRef = useRef(null);
  const [step, setStep] = useState("root");

  useModalA11y(boxRef, onClose, show);

  useEffect(() => {
    if (show) setStep("root");
  }, [show]);

  useEffect(() => {
    if (!show) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [show]);

  if (!show) return null;

  const go = (to) => {
    onClose?.();
    const redirect = new URLSearchParams(location.search).get("redirect");
    if (!redirect) { navigate(to); return; }
    const [path, qs] = to.split("?");
    const next = new URLSearchParams(qs || "");
    if (!next.get("redirect")) next.set("redirect", redirect);
    const q = next.toString();
    navigate(q ? `${path}?${q}` : path);
  };

  const heading = {
    root: t("nav.loginModal.title", "Register / Login"),
    clinician: t("nav.loginModal.clinician", "Doctor / Physiotherapist"),
    corporate: t("nav.loginModal.corporate", "Corporate"),
  }[step];

  const subtitle = {
    root: t("nav.loginModal.subtitle", "Please identify yourself to continue."),
    clinician: t("nav.loginModal.clinicianSub", "Choose Doctor or Physiotherapist login."),
    corporate: t("nav.loginModal.corporateSub", "Choose Company Login or Employee Login."),
  }[step];

  return (
    <div
      className="lrm-overlay"
      onClick={onClose}
      style={{
        position:"fixed", inset:0, zIndex:12000,
        display:"flex", alignItems:"center", justifyContent:"center",
        padding:"20px", background:"rgba(18,59,74,.55)", backdropFilter:"blur(4px)",
      }}
    >
      <style>{`
        @keyframes lrmIn{from{opacity:0;transform:scale(.96) translateY(8px)}to{opacity:1;transform:none}}
        .lrm-box{animation:lrmIn .22s ease;}
        .lrm-choice{display:flex;align-items:center;gap:12px;width:100%;padding:14px 14px;
          border:1.5px solid #e2e8e8;border-radius:14px;background:#fff;cursor:pointer;
          font-family:'Inter',sans-serif;transition:border-color .16s,background .16s,transform .16s;}
        .lrm-choice:hover,.lrm-choice:focus-visible{border-color:rgba(91,158,50,.55);background:#f0fdf4;transform:translateY(-1px);outline:none;}
        .lrm-ic{width:44px;height:44px;border-radius:12px;background:rgba(18,59,74,.07);display:flex;
          align-items:center;justify-content:center;font-size:22px;flex-shrink:0;}
        .lrm-title{display:block;font-size:15px;font-weight:700;color:${TEAL};line-height:1.3;}
        .lrm-desc{display:block;font-size:12.5px;color:#5b6b6c;margin-top:3px;line-height:1.4;}
        .lrm-arrow{margin-left:auto;color:${EMERALD};font-weight:700;font-size:16px;flex-shrink:0;}
        .lrm-back{background:none;border:none;color:${TEAL};font-family:'Inter',sans-serif;
          font-size:13px;font-weight:600;cursor:pointer;padding:0;margin-bottom:12px;}
        .lrm-close{position:absolute;top:14px;right:14px;width:34px;height:34px;border:none;
          border-radius:8px;background:#f1f5f9;color:${TEAL};font-size:20px;cursor:pointer;line-height:1;}
        @media (prefers-reduced-motion:reduce){.lrm-box,.lrm-choice{animation:none;transition:none;}}
      `}</style>
      <div
        ref={boxRef}
        className="lrm-box"
        role="dialog"
        aria-modal="true"
        aria-labelledby="lrm-heading"
        onClick={(e) => e.stopPropagation()}
        style={{
          position:"relative", background:"#fff", borderRadius:"20px",
          padding:"28px 24px 22px", maxWidth:"420px", width:"100%",
          boxShadow:"0 24px 60px rgba(18,59,74,.25)",
        }}
      >
        <button type="button" className="lrm-close" onClick={onClose}
          aria-label={t("nav.loginModal.close", "Close")}>×</button>

        {step !== "root" && (
          <button type="button" className="lrm-back" onClick={() => setStep("root")}>
            ← {t("nav.loginModal.back", "Back")}
          </button>
        )}

        <h2 id="lrm-heading" style={{
          fontFamily:"'Manrope',sans-serif", fontSize:"22px", fontWeight:"700",
          color:TEAL, margin:"0 28px 6px 0",
        }}>{heading}</h2>
        <p style={{
          fontFamily:"'Inter',sans-serif", fontSize:"14px", color:"#5b6b6c",
          margin:"0 0 18px", lineHeight:"1.55",
        }}>{subtitle}</p>

        <div style={{ display:"flex", flexDirection:"column", gap:"10px" }}>
          {step === "root" && (
            <>
              <ChoiceButton
                icon="🧑‍⚕️"
                title={t("nav.loginModal.patient", "Patient")}
                desc={t("nav.loginModal.patientDesc", "Book consultations and manage your care")}
                onClick={() => go("/login")}
              />
              <ChoiceButton
                icon="👨‍⚕️"
                title={t("nav.loginModal.clinician", "Doctor / Physiotherapist")}
                desc={t("nav.loginModal.clinicianDesc", "Open your clinical panel")}
                onClick={() => setStep("clinician")}
              />
              <ChoiceButton
                icon="🏢"
                title={t("nav.loginModal.corporate", "Corporate")}
                desc={t("nav.loginModal.corporateDesc", "Company Login or Employee Login")}
                onClick={() => setStep("corporate")}
              />
            </>
          )}

          {step === "clinician" && (
            <>
              <ChoiceButton
                icon="👨‍⚕️"
                title={t("nav.loginModal.doctor", "Doctor Login")}
                desc={t("nav.loginModal.doctorDesc", "Manage appointments and consultations")}
                onClick={() => go("/login?staff=doctor")}
              />
              <ChoiceButton
                icon="🏃"
                title={t("nav.loginModal.physio", "Physiotherapist Login")}
                desc={t("nav.loginModal.physioDesc", "Manage therapy sessions and schedule")}
                onClick={() => go("/login?staff=physiotherapist")}
              />
            </>
          )}

          {step === "corporate" && (
            <>
              <ChoiceButton
                icon="🏢"
                title={t("nav.loginModal.company", "Company Login")}
                desc={t("nav.loginModal.companyDesc", "HR and company admin access")}
                onClick={() => go("/company/login")}
              />
              <ChoiceButton
                icon="🧑‍💻"
                title={t("nav.loginModal.employee", "Employee Login")}
                desc={t("nav.loginModal.employeeDesc", "Use the Patient ID from your welcome email")}
                onClick={() => go("/company/employee-login")}
              />
            </>
          )}
        </div>

        {step === "root" && (
          <p style={{
            fontFamily:"'Inter',sans-serif", fontSize:"12px", color:"#6b7688",
            margin:"16px 0 0", textAlign:"center", lineHeight:"1.5",
          }}>
            {t("nav.loginModal.otherPrefix", "Hospital or Admin?")}{" "}
            <button type="button" onClick={() => go("/login?staff=hospital")}
              style={{ background:"none", border:"none", color:EMERALD, fontWeight:"700",
                cursor:"pointer", fontFamily:"'Inter',sans-serif", fontSize:"12px", padding:0 }}>
              {t("nav.loginModal.hospital", "Hospital login")}
            </button>
            {" · "}
            <button type="button" onClick={() => go("/login?staff=admin")}
              style={{ background:"none", border:"none", color:EMERALD, fontWeight:"700",
                cursor:"pointer", fontFamily:"'Inter',sans-serif", fontSize:"12px", padding:0 }}>
              {t("nav.loginModal.admin", "Admin login")}
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
