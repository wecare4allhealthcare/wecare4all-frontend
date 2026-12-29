/**
 * theme.js — JS mirror of src/styles/design-tokens.css
 * Prefer CSS variables in components; this file exists for the few
 * screens that still import COLORS.
 */
export const COLORS = {
  primary:       "#5B9E32",
  primaryDark:   "#4A7F28",
  primaryLight:  "#7FBE3B",
  primaryBg:     "#E5F0DE",
  primaryBorder: "#bbf7d0",
  navy:          "#123B4A",
  navyDark:      "#06151A",
  navyMid:       "#0E2E3A",
  teal:          "#16838A",
  sky:           "#0369a1",
  violet:        "#16838A",
  amber:         "#b45309",
  rose:          "#be123c",
  text:          "#263238",
  muted:         "#5C6B70",
  light:         "#94a3b8",
  bgLight:       "#f0f6fc",
  bgMid:         "#FAFBF8",
  border:        "#DCE9E8",
  white:         "#ffffff",
  onDarkAccent:  "#A8D989",
  onDarkSub:     "rgba(255,255,255,0.70)",
  onDarkMuted:   "rgba(255,255,255,0.45)",
  gradPrimary:   "linear-gradient(135deg,#5B9E32,#4A7F28)",
  gradNavy:      "linear-gradient(135deg,#123B4A,#0E2E3A)",
  gradHero:      "linear-gradient(-45deg,#06151A,#123B4A,#0A2029,#0E2E3A,#123B4A)",
  gradCTA:       "linear-gradient(135deg,#4A7F28,#5B9E32,#7FBE3B)",
};
export const FONTS = {
  heading: "'Manrope',sans-serif",
  body:    "'Inter',system-ui,sans-serif",
};
export const CSS_VARS = `
  :root {
    --green:     ${COLORS.primary};
    --green-d:   ${COLORS.primaryDark};
    --green-l:   ${COLORS.primaryLight};
    --green-bg:  ${COLORS.primaryBg};
    --navy:      ${COLORS.navy};
    --navy-d:    ${COLORS.navyDark};
    --navy-m:    ${COLORS.navyMid};
    --text:      ${COLORS.text};
    --muted:     ${COLORS.muted};
    --border:    ${COLORS.border};
    --bg:        ${COLORS.bgLight};
    --white:     ${COLORS.white};
    --shadow-sm: 0 2px 8px rgba(18,59,74,.06);
    --shadow-md: 0 4px 20px rgba(18,59,74,.09);
    --shadow-lg: 0 12px 36px rgba(18,59,74,.13);
    --shadow-xl: 0 20px 60px rgba(18,59,74,.16);
  }
`;
export const ANIMATIONS = `
  @keyframes ticker    { 0%{transform:translateX(0)} 100%{transform:translateX(-50%)} }
  @keyframes gradShift { 0%,100%{background-position:0% 50%} 50%{background-position:100% 50%} }
  @keyframes fadeUp    { from{opacity:0;transform:translateY(28px)} to{opacity:1;transform:translateY(0)} }
  @keyframes shimmer   { 0%{background-position:-200% center} 100%{background-position:200% center} }
  @keyframes pulseDot  { 0%,100%{box-shadow:0 0 0 0 rgba(16,185,129,.45)} 50%{box-shadow:0 0 0 8px rgba(16,185,129,0)} }
  @keyframes floatY    { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-10px)} }
  @keyframes spinSlow  { to{transform:translateY(-50%) rotate(360deg)} }
  @keyframes spin      { to{transform:rotate(360deg)} }
  @keyframes countUp   { from{opacity:0;transform:scale(.8)} to{opacity:1;transform:scale(1)} }
`;
