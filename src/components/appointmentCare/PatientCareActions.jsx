import { useState } from "react";
import { useTranslation } from "react-i18next";
import RescheduleModal from "./RescheduleModal";
import MessageDoctorModal from "./MessageDoctorModal";
import { MAX_RESCHEDULES, isFutureSlot } from "./careUtils";

const btn = { background: "#eff8ff", border: "1.5px solid #93c5fd", color: "var(--wc-teal)" };

export default function PatientCareActions({ appt, onChanged }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(null);
  const close = () => setOpen(null);

  if (!appt.doctor_id) return null;
  // reschedule_count is absent until migration_028 has run.
  const canReschedule = appt.reschedule_count != null
    && ["pending", "approved"].includes(appt.status)
    && ["inperson", "home"].includes(appt.appointment_type)
    && !["refund_pending", "refunded"].includes(appt.payment_status)
    && isFutureSlot(appt);
  const limitReached = (appt.reschedule_count || 0) >= MAX_RESCHEDULES;
  const canMessage = ["approved", "completed"].includes(appt.status);

  return (
    <>
      {canReschedule && (limitReached ? (
        <span style={{ alignSelf: "center", fontFamily: "'Inter',sans-serif", fontSize: 12, color: "var(--wc-muted)" }}>
          {t("appointmentCare.reschedule.limitReached", "Reschedule limit reached")}
        </span>
      ) : (
        <button type="button" className="act-btn" style={btn} onClick={() => setOpen("reschedule")}>
          {t("appointmentCare.reschedule.button", "Reschedule")}
        </button>
      ))}
      {canMessage && (
        <button type="button" className="act-btn" style={btn} onClick={() => setOpen("message")}>
          💬 {t("appointmentCare.message.button", "Message Doctor")}
        </button>
      )}
      {open === "reschedule" && (
        <RescheduleModal appt={appt} onClose={close} onDone={() => { close(); onChanged?.(); }} />
      )}
      {open === "message" && <MessageDoctorModal appt={appt} onClose={close} />}
    </>
  );
}
