import { useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import api from "../../services/api";
import CareModal from "./CareModal";
import {
  MAX_RESCHEDULES, MAX_RESCHEDULE_DAYS_AHEAD, addDays, apiError, busy, formatDate, formatTime, istDate, ui,
} from "./careUtils";

const DOTS = { available: "#22c55e", limited: "#f59e0b", full: "#ef4444", none: "#cbd5e1" };

export default function RescheduleModal({ appt, onClose, onDone }) {
  const { t } = useTranslation();
  const dateId = useId();
  const today = istDate();
  const maxDate = istDate(MAX_RESCHEDULE_DAYS_AHEAD);

  const [week, setWeek] = useState(0);
  const [preview, setPreview] = useState([]);
  const [date, setDate] = useState(() => istDate(1));
  const [slot, setSlot] = useState("");
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState(null);
  const [reload, setReload] = useState(0);

  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= today && date <= maxDate;

  useEffect(() => {
    let live = true;
    setPreview([]);
    api.get(`/doctors/${appt.doctor_id}/availability-preview`, { params: { from_date: addDays(today, week * 7) } })
      .then((r) => live && setPreview(r.data.preview || []))
      .catch(() => {});
    return () => { live = false; };
  }, [appt.doctor_id, today, week]);

  useEffect(() => {
    setInfo(null);
    setSlot("");
    setLoadError("");
    if (!validDate) { setLoading(false); return undefined; }
    let live = true;
    setLoading(true);
    api.get(`/appointment-care/${appt.id}/reschedule-slots`, { params: { date_str: date } })
      .then((r) => live && setInfo(r.data))
      .catch((e) => live && setLoadError(apiError(e, t("appointmentCare.reschedule.loadFailed", "Couldn't load available slots. Please try again."))))
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [appt.id, date, validDate, reload, t]);

  const pickDate = (d) => { setDate(d); setError(""); };

  const submit = async () => {
    if (!slot || saving) return;
    setSaving(true);
    setError("");
    try {
      const r = await api.put(`/appointment-care/${appt.id}/reschedule`, {
        appointment_date: date, appointment_time: slot,
      });
      setResult(r.data);
    } catch (e) {
      setError(apiError(e, t("appointmentCare.reschedule.failed", "Couldn't reschedule. Please try again.")));
      if (e?.response?.status === 409) setReload((n) => n + 1);
    } finally {
      setSaving(false);
    }
  };

  const doctor = appt.doctors?.full_name || t("appointmentCare.yourDoctor", "Your doctor");
  const title = t("appointmentCare.reschedule.title", "Reschedule appointment");

  if (result) {
    const moved = result.appointment;
    return (
      <CareModal key="done" title={t("appointmentCare.reschedule.doneTitle", "Appointment rescheduled")} onClose={onDone}>
        <div role="status">
          <p style={{ ...ui.text, color: "var(--wc-navy)", fontWeight: 700, fontSize: 15 }}>
            {formatDate(moved.appointment_date)} · {formatTime(moved.appointment_time)} IST
          </p>
          {moved.doctor_address && <p style={ui.text}>📍 {moved.doctor_address}</p>}
          <p style={ui.notice}>
            {result.was_approved
              ? t("appointmentCare.reschedule.doneReconfirm", "Your appointment is pending again. {{doctor}} needs to confirm the new time.", { doctor })
              : t("appointmentCare.reschedule.donePending", "{{doctor}} has been notified and will confirm the new time.", { doctor })}
          </p>
        </div>
        <div style={ui.actions}>
          <button type="button" style={ui.primary} onClick={onDone}>{t("appointmentCare.done", "Done")}</button>
        </div>
      </CareModal>
    );
  }

  const remaining = info?.reschedules_remaining ?? Math.max(0, MAX_RESCHEDULES - (appt.reschedule_count || 0));
  const slots = info?.slots || [];
  const chosen = slots.find((s) => s.time_24 === slot);
  const navBtn = { background: "none", border: "1px solid var(--wc-border)", borderRadius: 8, width: 32, height: 32, cursor: "pointer", fontSize: 16, color: "var(--wc-navy)" };
  const statusLabel = {
    available: t("appointmentCare.reschedule.available", "available"),
    limited: t("appointmentCare.reschedule.limited", "few slots left"),
    full: t("appointmentCare.reschedule.full", "fully booked"),
    none: t("appointmentCare.reschedule.unavailable", "unavailable"),
  };

  return (
    <CareModal key="form" title={title} onClose={onClose} locked={saving}
      subtitle={`${doctor} · ${t("appointmentCare.reschedule.current", "Currently")} ${formatDate(appt.appointment_date)}, ${formatTime(appt.appointment_time)} IST`}>
      <div style={ui.notice}>
        {appt.status === "approved"
          ? t("appointmentCare.reschedule.warnApproved", "Moving this appointment sets it back to pending until your doctor confirms the new time.")
          : t("appointmentCare.reschedule.warnPending", "Your doctor will need to confirm the new time.")}
        {" "}
        {appt.payment_status === "paid" && `${t("appointmentCare.reschedule.paymentKept", "Your payment carries over.")} `}
        <strong>{t("appointmentCare.reschedule.remaining", "Reschedules left: {{n}}", { n: remaining })}</strong>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <button type="button" style={busy(navBtn, week === 0)} disabled={week === 0} onClick={() => setWeek((w) => w - 1)}
          aria-label={t("appointmentCare.reschedule.prevWeek", "Previous week")}>‹</button>
        <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--wc-muted)" }}>
          {formatDate(addDays(today, week * 7), { day: "numeric", month: "short" })} – {formatDate(addDays(today, week * 7 + 6), { day: "numeric", month: "short" })}
        </span>
        <button type="button" style={busy(navBtn, addDays(today, (week + 1) * 7) > maxDate)}
          disabled={addDays(today, (week + 1) * 7) > maxDate} onClick={() => setWeek((w) => w + 1)}
          aria-label={t("appointmentCare.reschedule.nextWeek", "Next week")}>›</button>
      </div>

      {preview.length > 0 && (
        <div role="group" aria-label={t("appointmentCare.reschedule.chooseDay", "Choose a day")}
          style={{ display: "grid", gridTemplateColumns: "repeat(7,minmax(0,1fr))", gap: 4, marginBottom: 14 }}>
          {preview.map((d) => {
            const on = d.date === date;
            const off = d.date > maxDate || d.status === "none";
            return (
              <button key={d.date} type="button" disabled={off} aria-pressed={on} onClick={() => pickDate(d.date)}
                aria-label={`${formatDate(d.date, { weekday: "long", day: "numeric", month: "long" })}, ${statusLabel[d.status] || ""}`}
                style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, padding: "7px 0", borderRadius: 8,
                  border: "1px solid var(--wc-border)", background: on ? "var(--wc-navy)" : "var(--wc-warm-white)",
                  color: on ? "#fff" : "var(--wc-navy)", cursor: off ? "not-allowed" : "pointer", opacity: off ? 0.45 : 1, fontFamily: "inherit" }}>
                <span style={{ fontSize: 10.5 }}>{formatDate(d.date, { weekday: "short" })}</span>
                <span style={{ fontSize: 14, fontWeight: 700 }}>{Number(d.date.slice(8, 10))}</span>
                <span aria-hidden="true" style={{ width: 6, height: 6, borderRadius: "50%", background: DOTS[d.status] || DOTS.none }} />
              </button>
            );
          })}
        </div>
      )}

      <label htmlFor={dateId} style={ui.label}>{t("appointmentCare.reschedule.newDate", "New date")}</label>
      <input id={dateId} type="date" min={today} max={maxDate} value={date} onChange={(e) => pickDate(e.target.value)} style={ui.input} />
      {!validDate && (
        <p style={ui.error}>{t("appointmentCare.reschedule.dateRange", "Choose a date within the next {{n}} days.", { n: MAX_RESCHEDULE_DAYS_AHEAD })}</p>
      )}

      <div style={{ marginTop: 14 }} aria-live="polite">
        {loading && <p style={ui.text}>{t("appointmentCare.reschedule.loading", "Loading slots…")}</p>}
        {loadError && (
          <div>
            <p role="alert" style={{ ...ui.error, margin: "0 0 8px" }}>{loadError}</p>
            <button type="button" style={{ ...ui.secondary, padding: "7px 12px", fontSize: 12.5 }} onClick={() => setReload((n) => n + 1)}>
              {t("appointmentCare.retry", "Try again")}
            </button>
          </div>
        )}
        {info && !slots.some((s) => s.available) && (
          <p style={ui.text}>
            {info.on_leave
              ? t("appointmentCare.reschedule.onLeave", "The doctor is on leave on this date. Please choose another day.")
              : t("appointmentCare.reschedule.noSlots", "No open slots on this date. Please choose another day.")}
          </p>
        )}
        {slots.length > 0 && (
          <div role="group" aria-label={t("appointmentCare.reschedule.chooseTime", "Choose a time")}
            style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(96px,1fr))", gap: 8 }}>
            {slots.map((s) => {
              const on = s.time_24 === slot;
              return (
                <button key={s.time_24} type="button" disabled={!s.available} aria-pressed={on} onClick={() => setSlot(s.time_24)}
                  style={{ padding: "9px 6px", borderRadius: 8, fontFamily: "inherit", fontSize: 13, fontWeight: 600,
                    border: `1.5px solid ${on ? "var(--wc-green-dark)" : "var(--wc-border)"}`,
                    background: on ? "var(--wc-sage)" : "#fff", color: s.available ? "var(--wc-navy)" : "#94a3b8",
                    textDecoration: s.available || s.current ? "none" : "line-through", cursor: s.available ? "pointer" : "not-allowed" }}>
                  {s.time_12 || formatTime(s.time_24)}
                  {s.current && <span style={{ display: "block", fontSize: 10.5 }}>{t("appointmentCare.reschedule.currentSlot", "Current")}</span>}
                </button>
              );
            })}
          </div>
        )}
        {chosen?.address && <p style={{ ...ui.text, margin: "12px 0 0" }}>📍 {chosen.address}</p>}
      </div>

      {error && <p role="alert" style={ui.error}>{error}</p>}

      <div style={ui.actions}>
        <button type="button" style={busy(ui.secondary, saving)} disabled={saving} onClick={onClose}>
          {t("appointmentCare.cancel", "Cancel")}
        </button>
        <button type="button" style={busy(ui.primary, !slot || saving)} disabled={!slot || saving} onClick={submit}>
          {saving ? t("appointmentCare.saving", "Saving…") : t("appointmentCare.reschedule.confirm", "Confirm new time")}
        </button>
      </div>
    </CareModal>
  );
}
