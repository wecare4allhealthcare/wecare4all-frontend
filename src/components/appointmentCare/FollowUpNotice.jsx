import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { bookingLink, formatDate, istDate } from "./careUtils";

const box = {
  background: "var(--wc-light-teal)", border: "1px solid #a7d3d5", borderRadius: 10, padding: "10px 12px",
  marginBottom: 10, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap",
  fontFamily: "'Inter',sans-serif",
};

export default function FollowUpNotice({ appt, showDoctor = false }) {
  const { t } = useTranslation();
  if (appt.status !== "completed" || !appt.follow_up_date) return null;
  const doctor = appt.doctors?.full_name || t("appointmentCare.yourDoctor", "Your doctor");
  const date = formatDate(appt.follow_up_date);
  return (
    <div style={box}>
      <div style={{ flex: "1 1 220px", minWidth: 0 }}>
        <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: "var(--wc-navy)" }}>
          🔔 {showDoctor
            ? t("appointmentCare.followUp.withDoctor", "Follow-up with {{doctor}} around {{date}}", { doctor, date })
            : t("appointmentCare.followUp.recommended", "Follow-up recommended around {{date}}", { date })}
        </p>
        {showDoctor && appt.family_member_id && appt.patient_name && (
          <p style={{ margin: "2px 0 0", fontSize: 12, color: "var(--wc-muted)" }}>
            {t("appointmentCare.followUp.forPatient", "For {{name}}", { name: appt.patient_name })}
          </p>
        )}
        {appt.follow_up_note && (
          <p style={{ margin: "3px 0 0", fontSize: 12.5, color: "#374151", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
            {appt.follow_up_note}
          </p>
        )}
      </div>
      <Link to={bookingLink(appt)} className="act-btn"
        style={{ background: "linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))", color: "#fff" }}>
        {t("appointmentCare.followUp.book", "Book follow-up")}
      </Link>
    </div>
  );
}

// Shown above the tabs so follow-ups aren't hidden inside the Past tab.
export function FollowUpBanner({ appointments }) {
  const { t } = useTranslation();
  const cutoff = istDate(-30);
  const rebooked = (a) => appointments.some((b) =>
    b.id !== a.id && b.doctor_id === a.doctor_id
    && (b.family_member_id || null) === (a.family_member_id || null)
    && ["pending", "approved", "completed"].includes(b.status)
    && String(b.created_at || "") > String(a.created_at || ""));
  const due = appointments
    .filter((a) => a.status === "completed" && a.follow_up_date && a.follow_up_date >= cutoff && !rebooked(a))
    .sort((a, b) => a.follow_up_date.localeCompare(b.follow_up_date));
  if (!due.length) return null;
  return (
    <section aria-label={t("appointmentCare.followUp.heading", "Upcoming follow-ups")} style={{ marginBottom: 22 }}>
      <h2 style={{ fontSize: 18, fontWeight: 700, color: "var(--wc-navy)", margin: "0 0 10px" }}>
        {t("appointmentCare.followUp.heading", "Upcoming follow-ups")}
      </h2>
      {due.map((a) => <FollowUpNotice key={a.id} appt={a} showDoctor />)}
    </section>
  );
}
