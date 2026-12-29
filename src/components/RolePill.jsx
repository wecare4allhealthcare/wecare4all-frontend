const LABELS = {
  patient: "Patient Portal",
  doctor: "Doctor Portal",
  physiotherapist: "Physiotherapist",
  hospital: "Hospital Partner",
  company: "Corporate Portal",
  company_super_admin: "Corporate Portal",
  hr_admin: "Corporate Portal",
  employee: "Corporate Portal",
  admin: "Admin Console",
};

export function roleLabel(role) {
  return LABELS[role] || null;
}

export default function RolePill({ role, label, tone = "onDark" }) {
  const text = label || roleLabel(role);
  if (!text) return null;
  const onDark = tone === "onDark";
  return (
    <span
      className="wc-role-pill"
      style={{
        display: "inline-flex",
        alignItems: "center",
        padding: "3px 10px",
        borderRadius: 999,
        fontFamily: "'Inter', sans-serif",
        fontSize: 11,
        fontWeight: 700,
        letterSpacing: "0.04em",
        textTransform: "uppercase",
        background: onDark ? "rgba(255,255,255,.14)" : "var(--wc-sage)",
        color: onDark ? "var(--wc-green-pale)" : "var(--wc-green-dark)",
        border: onDark ? "1px solid rgba(255,255,255,.18)" : "1px solid #bbf7d0",
        whiteSpace: "nowrap",
      }}
    >
      {text}
    </span>
  );
}
