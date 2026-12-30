import { useState } from "react";
import {
  PHYSIO_LEGACY_THERAPY_AREAS, PHYSIO_PEDIATRIC_SUBAREAS, PHYSIO_SPECIALIZATIONS,
  PHYSIO_THERAPY_AREAS, joinTherapyAreas, parseTherapyAreas,
} from "../utils/physiotherapy";

const chip = {
  display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 10px",
  borderRadius: 50, border: "1.5px solid var(--wc-border)", background: "#fff",
  fontFamily: "inherit", fontSize: 12.5, fontWeight: 600, color: "#374151", cursor: "pointer",
};

export default function PhysioTherapyAreas({ value, onChange, disabled = false }) {
  const selected = parseTherapyAreas(value);
  const [custom, setCustom] = useState("");
  const pediatric = new Set(["Pediatric Therapy", ...PHYSIO_PEDIATRIC_SUBAREAS].map((s) => s.toLowerCase()));
  const primary = PHYSIO_THERAPY_AREAS.filter((s) => !pediatric.has(s.toLowerCase()));
  const customSelected = selected.filter((s) => !PHYSIO_SPECIALIZATIONS.includes(s));
  const legacySelected = selected.filter((s) => PHYSIO_LEGACY_THERAPY_AREAS.includes(s));

  const toggle = (area) => {
    if (disabled) return;
    const on = selected.some((s) => s.toLowerCase() === area.toLowerCase());
    onChange(joinTherapyAreas(on ? selected.filter((s) => s.toLowerCase() !== area.toLowerCase()) : [...selected, area]));
  };

  const addCustom = () => {
    const area = custom.trim();
    if (!area || disabled) return;
    onChange(joinTherapyAreas([...selected, area]));
    setCustom("");
  };

  const renderChip = (area) => {
    const on = selected.some((s) => s.toLowerCase() === area.toLowerCase());
    return (
      <button key={area} type="button" aria-pressed={on} disabled={disabled} onClick={() => toggle(area)}
        style={{ ...chip, background: on ? "var(--wc-sage)" : "#fff", borderColor: on ? "var(--wc-green)" : "var(--wc-border)",
          color: on ? "var(--wc-green)" : "#374151", opacity: disabled ? 0.6 : 1, cursor: disabled ? "not-allowed" : "pointer" }}>
        {on ? "✓ " : ""}{area}
      </button>
    );
  };

  return (
    <div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {primary.slice(0, 3).map(renderChip)}
      </div>
      <p style={{ margin: "10px 0 6px", fontSize: 11.5, fontWeight: 700, color: "var(--wc-muted)" }}>Pediatric Therapy</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {["Pediatric Therapy", ...PHYSIO_PEDIATRIC_SUBAREAS].map(renderChip)}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
        {primary.slice(3).map(renderChip)}
        {[...legacySelected, ...customSelected].map(renderChip)}
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
        <input value={custom} disabled={disabled} onChange={(e) => setCustom(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCustom(); } }}
          placeholder="Add a custom therapy area" aria-label="Custom therapy area"
          style={{ flex: "1 1 180px", minWidth: 0, border: "1.5px solid var(--wc-border)", borderRadius: 9, padding: "9px 12px", fontFamily: "inherit", fontSize: 13.5 }} />
        <button type="button" onClick={addCustom} disabled={disabled || !custom.trim()}
          style={{ ...chip, borderRadius: 9, opacity: disabled || !custom.trim() ? 0.6 : 1 }}>
          Add
        </button>
      </div>
    </div>
  );
}
