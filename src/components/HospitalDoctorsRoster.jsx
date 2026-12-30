import { EMPTY_HOSPITAL_DOCTOR, normalizeHospitalDoctors } from "../utils/hospitalDoctors";

const inp = {
  width: "100%", border: "1.5px solid var(--wc-border)", borderRadius: 9,
  padding: "9px 12px", fontFamily: "inherit", fontSize: 13.5,
};

export default function HospitalDoctorsRoster({ value, onChange, disabled = false, lockedNote }) {
  const doctors = normalizeHospitalDoctors(value);
  const rows = doctors.length ? doctors : [];

  const setRow = (idx, key, next) => {
    const list = rows.map((row, i) => (i === idx ? { ...row, [key]: next } : row));
    onChange(list);
  };

  if (disabled && lockedNote) {
    return (
      <p style={{ fontFamily: "'Inter',sans-serif", fontSize: 13, color: "var(--wc-muted)", margin: "0 0 12px" }}>
        {lockedNote}
      </p>
    );
  }

  return (
    <div style={{ marginBottom: 12 }}>
      {rows.map((doc, idx) => (
        <div key={idx} style={{ border: "1px solid var(--wc-border)", borderRadius: 10, padding: 10, marginBottom: 8 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 8 }}>
            <input style={inp} placeholder="Name" value={doc.name} disabled={disabled}
              onChange={(e) => setRow(idx, "name", e.target.value)} />
            <input style={inp} placeholder="Qualification" value={doc.qualification} disabled={disabled}
              onChange={(e) => setRow(idx, "qualification", e.target.value)} />
            <input style={inp} placeholder="Reg. No" value={doc.registration_number} disabled={disabled}
              onChange={(e) => setRow(idx, "registration_number", e.target.value)} />
            <input style={inp} placeholder="Specialization" value={doc.specialization} disabled={disabled}
              onChange={(e) => setRow(idx, "specialization", e.target.value)} />
            <input style={inp} placeholder="Years of Experience" value={doc.years_of_experience} disabled={disabled}
              onChange={(e) => setRow(idx, "years_of_experience", e.target.value)} />
            <input style={inp} placeholder="OPD Timings" value={doc.opd_timings} disabled={disabled}
              onChange={(e) => setRow(idx, "opd_timings", e.target.value)} />
          </div>
          {!disabled && (
            <button type="button" onClick={() => onChange(rows.filter((_, i) => i !== idx))}
              style={{ marginTop: 8, background: "#fef2f2", border: "none", color: "#991b1b", borderRadius: 7,
                cursor: "pointer", fontSize: 13, padding: "6px 10px" }}>
              Remove doctor
            </button>
          )}
        </div>
      ))}
      {!disabled && (
        <button type="button" onClick={() => onChange([...rows, { ...EMPTY_HOSPITAL_DOCTOR }])}
          style={{ background: "var(--wc-sage, #e6f4ea)", border: "1px dashed #86efac", color: "#15803d",
            borderRadius: 8, padding: "8px 14px", fontFamily: "'Inter',sans-serif", fontWeight: 600,
            fontSize: 12.5, cursor: "pointer" }}>
          + Add Doctor
        </button>
      )}
    </div>
  );
}
