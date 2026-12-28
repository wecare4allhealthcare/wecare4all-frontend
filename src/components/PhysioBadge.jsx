import { useTranslation } from "react-i18next";
import { qualificationBadges } from "../utils/physiotherapy";

const pill = {
  display: "inline-flex", alignItems: "center", borderRadius: "50px",
  fontFamily: "'Inter',sans-serif", fontSize: "11px", fontWeight: "700", lineHeight: 1.4,
};

export default function PhysioBadge({ qualification, onDark = false }) {
  const { t } = useTranslation();
  return (
    <span style={{ display: "inline-flex", flexWrap: "wrap", gap: "5px", alignItems: "center" }}>
      <span style={{
        ...pill, gap: "6px", padding: "2px 10px 2px 3px",
        background: onDark ? "rgba(56,189,248,.16)" : "#eff8ff",
        color: onDark ? "#bae6fd" : "var(--wc-teal)",
        border: `1px solid ${onDark ? "rgba(56,189,248,.4)" : "#bae6fd"}`,
      }}>
        <span style={{ background: "var(--wc-teal)", color: "#fff", borderRadius: "50px", padding: "1px 6px", fontSize: "10px" }}>PT</span>
        {t("physioPage.badge", "Certified Physiotherapist")}
      </span>
      {qualificationBadges(qualification).map((q) => (
        <span key={q} style={{
          ...pill, padding: "2px 9px",
          background: onDark ? "rgba(255,255,255,.12)" : "var(--wc-sage)",
          color: onDark ? "#fff" : "#15803d",
          border: `1px solid ${onDark ? "rgba(255,255,255,.25)" : "#86efac"}`,
        }}>{q}</span>
      ))}
    </span>
  );
}
