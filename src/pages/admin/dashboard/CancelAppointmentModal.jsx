import { useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useModalA11y } from "../../../hooks/useModalA11y";

export default function CancelAppointmentModal({ appt, onConfirm, onClose, busy = false }) {
  const { t } = useTranslation();
  const [reason,setReason]=useState("");
  const boxRef = useRef(null);
  useModalA11y(boxRef, onClose);
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.5)",zIndex:3000,
      display:"flex",alignItems:"flex-end",justifyContent:"center"}}
      onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div ref={boxRef} role="dialog" aria-modal="true" style={{background:"#fff",width:"100%",maxWidth:"480px",
        borderRadius:"20px 20px 0 0",padding:"22px",maxHeight:"90vh",overflowY:"auto"}}>

        <div style={{display:"flex",justifyContent:"space-between",
          alignItems:"flex-start",marginBottom:"14px"}}>
          <div>
            <h3 style={{fontFamily:"'Manrope',sans-serif",fontSize:"20px",
              fontWeight:"700",color:"var(--wc-navy)",margin:0}}>{t("adminPages.cancelAppointmentModal.title")}</h3>
            <p style={{fontFamily:"'Inter',sans-serif",fontSize:"12.5px",
              color:"var(--wc-muted)",margin:"3px 0 0"}}>
              {appt.patient_name} · {appt.appointment_date} {appt.appointment_time ? `${appt.appointment_time.slice(0,5)} IST` : ""}
            </p>
          </div>
          <button onClick={onClose}
            style={{background:"#f1f5f9",border:"none",width:"32px",height:"32px",
              borderRadius:"8px",cursor:"pointer",fontSize:"18px",color:"var(--wc-muted)",flexShrink:0}}>×</button>
        </div>

        <div style={{background:"#fef2f2",border:"1px solid #fecaca",borderRadius:"9px",
          padding:"10px 14px",marginBottom:"14px",fontFamily:"'Inter',sans-serif",
          fontSize:"12.5px",color:"#991b1b"}}>
          {t("adminPages.cancelAppointmentModal.emailNote")}
        </div>

        <div style={{marginBottom:"16px"}}>
          <label style={{display:"block",fontFamily:"'Inter',sans-serif",
            fontSize:"11px",fontWeight:"700",color:"#374151",marginBottom:"5px"}} htmlFor="admin-dashboard-note-for-patient-optional">
            {t("adminPages.cancelAppointmentModal.noteLabel")} <span style={{fontWeight:"400",color:"#6b7688"}}>{t("adminPages.cancelAppointmentModal.optional")}</span>
          </label>
          <textarea id="admin-dashboard-note-for-patient-optional" value={reason} onChange={e=>setReason(e.target.value)}
            rows={4} placeholder={t("adminPages.cancelAppointmentModal.notePlaceholder")}
            style={{width:"100%",border:"1.5px solid var(--wc-border)",borderRadius:"9px",
              padding:"11px 13px",fontFamily:"'Inter',sans-serif",fontSize:"14px",
              color:"#1e293b",background:"var(--wc-warm-white)",outline:"none",resize:"vertical",
              minHeight:"90px",lineHeight:"1.6",boxSizing:"border-box"}}/>
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:"11px",color:"#6b7688",
            margin:"5px 0 0"}}>
            {t("adminPages.cancelAppointmentModal.noteHint")}
          </p>
        </div>

        <div style={{display:"flex",gap:"10px"}}>
          <button onClick={()=>onConfirm(reason.trim())} disabled={busy}
            style={{flex:1,padding:"13px",borderRadius:"9px",border:"none",
              background:"linear-gradient(135deg,#dc2626,#b91c1c)",
              color:"#fff",fontFamily:"'Inter',sans-serif",
              fontWeight:"700",fontSize:"14px",cursor:busy?"wait":"pointer",
              opacity:busy?0.6:1}}>
            {t("adminPages.cancelAppointmentModal.confirmBtn")}
          </button>
          <button onClick={onClose}
            style={{padding:"13px 20px",borderRadius:"9px",
              border:"1.5px solid var(--wc-border)",background:"#fff",color:"var(--wc-muted)",
              fontFamily:"'Inter',sans-serif",fontWeight:"600",
              fontSize:"14px",cursor:"pointer"}}>
            {t("adminPages.cancelAppointmentModal.back")}
          </button>
        </div>
      </div>
    </div>
  );
}
