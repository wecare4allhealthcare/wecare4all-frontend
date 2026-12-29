import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import api from "../../../services/api";
import { showToast } from "../../../components/Toast";
import CareModal from "../../../components/appointmentCare/CareModal";
import { apiError, busy, formatDate, istDate, ui } from "../../../components/appointmentCare/careUtils";

const PRESETS = [7, 14, 30, 90];

function FollowUpModal({ appt, current, onClose, onSaved }) {
  const { t } = useTranslation();
  const dateId = useId();
  const noteId = useId();
  const [date, setDate] = useState(current.follow_up_date || "");
  const [note, setNote] = useState(current.follow_up_note || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const min = istDate(1);
  const max = istDate(730);
  const valid = date >= min && date <= max;
  const url = `/appointment-care/${appt.id}/follow-up`;

  const run = async (request, done) => {
    setSaving(true);
    setError("");
    try {
      const r = await request();
      showToast(done, "success");
      onSaved(r.data);
    } catch (e) {
      setError(apiError(e, t("appointmentCare.followUp.saveFailed", "Couldn't save the follow-up. Please try again.")));
      setSaving(false);
    }
  };

  const save = (e) => {
    e.preventDefault();
    if (!valid || saving) return;
    run(() => api.put(url, { follow_up_date: date, follow_up_note: note.trim() || null }),
      t("appointmentCare.followUp.saved", "Follow-up saved."));
  };
  const clear = () => run(() => api.delete(url), t("appointmentCare.followUp.cleared", "Follow-up cleared."));

  return (
    <CareModal title={t("appointmentCare.followUp.title", "Follow-up reminder")} subtitle={appt.patient_name}
      onClose={onClose} locked={saving} maxWidth={440}>
      <form onSubmit={save}>
        <p style={ui.text}>
          {t("appointmentCare.followUp.doctorHint", "The patient sees this on their dashboard and gets one reminder about two days before.")}
        </p>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
          {PRESETS.map((n) => (
            <button key={n} type="button" aria-pressed={date === istDate(n)} onClick={() => setDate(istDate(n))}
              style={{ ...ui.secondary, padding: "6px 11px", fontSize: 12.5,
                background: date === istDate(n) ? "var(--wc-sage)" : "#f1f5f9" }}>
              {t("appointmentCare.followUp.inDays", "{{n}} days", { n })}
            </button>
          ))}
        </div>
        <label htmlFor={dateId} style={ui.label}>{t("appointmentCare.followUp.dateLabel", "Follow-up date")}</label>
        <input id={dateId} type="date" required min={min} max={max} value={date}
          onChange={(e) => setDate(e.target.value)} style={{ ...ui.input, marginBottom: 12 }} />
        <label htmlFor={noteId} style={ui.label}>
          {t("appointmentCare.followUp.noteLabel", "Note for the patient (optional)")}
        </label>
        <textarea id={noteId} rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)}
          style={{ ...ui.input, resize: "vertical" }} />
        {error && <p role="alert" style={ui.error}>{error}</p>}
        <div style={ui.actions}>
          {current.follow_up_date && (
            <button type="button" style={{ ...busy(ui.danger, saving), marginRight: "auto" }} disabled={saving} onClick={clear}>
              {t("appointmentCare.followUp.clear", "Clear")}
            </button>
          )}
          <button type="button" style={busy(ui.secondary, saving)} disabled={saving} onClick={onClose}>
            {t("appointmentCare.cancel", "Cancel")}
          </button>
          <button type="submit" style={busy(ui.primary, saving || !valid)} disabled={saving || !valid}>
            {saving ? t("appointmentCare.saving", "Saving…") : t("appointmentCare.save", "Save")}
          </button>
        </div>
      </form>
    </CareModal>
  );
}

export default function FollowUpButton({ appt }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  // Kept locally so saving doesn't reload the whole list.
  const [saved, setSaved] = useState(null);
  if (appt.status !== "completed" || !("follow_up_date" in appt)) return null;
  const current = saved || appt;

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}
        style={{ padding: "7px 14px", borderRadius: 7, background: "#fffbeb", border: "1.5px solid #fde68a",
          color: "#b45309", fontFamily: "'Inter',sans-serif", fontSize: 12, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" }}>
        🔔 {current.follow_up_date
          ? t("appointmentCare.followUp.editButton", "Follow-up: {{date}}", { date: formatDate(current.follow_up_date) })
          : t("appointmentCare.followUp.setButton", "Set follow-up")}
      </button>
      {open && (
        <FollowUpModal appt={appt} current={current} onClose={() => setOpen(false)}
          onSaved={(data) => { setSaved(data); setOpen(false); }} />
      )}
    </>
  );
}
