import { useId, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import api from "../../services/api";
import CareModal from "./CareModal";
import { apiError, busy, ui } from "./careUtils";

function appointmentPrefill(appt, t) {
  const doctor = appt.doctors?.full_name || t("appointmentCare.message.doctorFallback", "your clinician");
  const when = [appt.appointment_date, appt.appointment_time].filter(Boolean).join(" ");
  return t(
    "appointmentCare.message.prefill",
    "Regarding appointment {{id}} with {{doctor}}{{when}}:\n\n",
    { id: appt.id, doctor, when: when ? ` on ${when}` : "" },
  );
}

export default function MessageCareTeamModal({ appt, onClose }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const fieldId = useId();
  const [message, setMessage] = useState(() => appointmentPrefill(appt, t));
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const send = async (e) => {
    e.preventDefault();
    if (!message.trim() || sending) return;
    setSending(true);
    setError("");
    try {
      const r = await api.post("/chat/patient/contact-admin", { message: message.trim() });
      navigate(`/patient/chat?open=${encodeURIComponent(r.data.conversation_id)}`);
    } catch (err) {
      setError(apiError(err, t("appointmentCare.message.failed", "Couldn't send your message. Please try again.")));
      setSending(false);
    }
  };

  return (
    <CareModal
      title={t("appointmentCare.message.title", "Message Care Team / Admin")}
      subtitle={t("appointmentCare.message.subtitle", "We Care 4 'all' support")}
      onClose={onClose}
      locked={sending}
    >
      <form onSubmit={send}>
        <p style={ui.text}>
          {t(
            "appointmentCare.message.hint",
            "Patients message the We Care 4 'all' care team, not the doctor directly. Replies may take time. For emergencies, call 112 or go to the nearest hospital.",
          )}
        </p>
        <label htmlFor={fieldId} style={ui.label}>{t("appointmentCare.message.label", "Your message")}</label>
        <textarea id={fieldId} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={2000} rows={5}
          style={{ ...ui.input, resize: "vertical" }} />
        {error && <p role="alert" style={ui.error}>{error}</p>}
        <div style={ui.actions}>
          <button type="button" style={busy(ui.secondary, sending)} disabled={sending} onClick={onClose}>
            {t("appointmentCare.cancel", "Cancel")}
          </button>
          <button type="submit" style={busy(ui.primary, sending || !message.trim())} disabled={sending || !message.trim()}>
            {sending ? t("appointmentCare.message.sending", "Sending…") : t("appointmentCare.message.send", "Send message")}
          </button>
        </div>
      </form>
    </CareModal>
  );
}
