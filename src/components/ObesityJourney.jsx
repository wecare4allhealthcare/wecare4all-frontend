/**
 * ObesityJourney.jsx — homepage animation strip (Nov 2026, client request).
 *
 * Sits directly under the "Find your IDEAL BODY WEIGHT" banner, in the
 * place of the removed "I am a Patient / I am a Hospital" cards.
 *
 * A looping 14-second SVG story: a man sits at a table eating and gets
 * heavier -> stands up -> walks along the line and becomes slim.
 * Pure SVG + CSS keyframes — no images, no libraries, no JS timers.
 * Respects prefers-reduced-motion (shows the slim end-state, no movement).
 *
 * Scoped CSS (.oj-) — touches nothing else on the page.
 */
import { Link } from "react-router-dom";

const CSS = `
.oj{background:linear-gradient(180deg,var(--wc-sage),#fff);padding:44px 0 40px;border-bottom:1px solid var(--wc-border);}
.oj-in{max-width:860px;margin:0 auto;padding:0 20px;text-align:center;font-family:'Inter',sans-serif;}
.oj h2{font-family:'Manrope',sans-serif;font-size:clamp(20px,2.6vw,28px);font-weight:800;color:var(--wc-navy);margin:0 0 6px;}
.oj-sub{font-size:14px;color:var(--wc-muted);margin:0 0 14px;line-height:1.6;}
.oj svg{width:100%;height:auto;display:block;max-width:760px;margin:0 auto;}
.oj-cap{position:relative;height:30px;margin:6px 0 16px;font-family:'Manrope',sans-serif;font-weight:800;font-size:clamp(15px,2vw,18px);}
.oj-cap span{position:absolute;inset:0;opacity:0;}
.oj-cap .c1{color:#b45309;animation:ojC1 14s linear infinite;}
.oj-cap .c2{color:#c2410c;animation:ojC2 14s linear infinite;}
.oj-cap .c3{color:#15803d;animation:ojC3 14s linear infinite;}
.oj-btn{display:inline-block;font-family:'Inter',sans-serif;font-weight:700;font-size:15px;color:#fff;text-decoration:none;
  background:linear-gradient(135deg,var(--wc-green),var(--wc-green-dark));padding:13px 26px;border-radius:999px;box-shadow:0 4px 16px rgba(14,116,144,.3);}

/* ---- timeline (14s loop) ---- */
.oj-sitter{animation:ojSit 14s linear infinite;}
.oj-walker{opacity:0;animation:ojWalkShow 14s linear infinite;}
.oj-walk-move{animation:ojMove 14s linear infinite;}
.oj-belly-s{transform-box:fill-box;transform-origin:left center;animation:ojBellyS 14s linear infinite;}
.oj-belly-w{transform-box:fill-box;transform-origin:center center;animation:ojBellyW 14s linear infinite;}
.oj-chin{animation:ojBob .7s ease-in-out infinite;}
.oj-bite{transform-origin:28px 100px;animation:ojBite 1s ease-in-out infinite;}
.oj-legA,.oj-armB{transform-box:fill-box;transform-origin:center top;animation:ojSwingA .6s ease-in-out infinite alternate;}
.oj-legB,.oj-armA{transform-box:fill-box;transform-origin:center top;animation:ojSwingB .6s ease-in-out infinite alternate;}
.oj-f1{animation:ojF1 14s linear infinite;}
.oj-f2{animation:ojF2 14s linear infinite;}
.oj-f3{animation:ojF3 14s linear infinite;}
.oj-flag{animation:ojWave 1.2s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:left bottom;}

@keyframes ojSit{0%{opacity:0}2%{opacity:1}34%{opacity:1}36%,100%{opacity:0}}
@keyframes ojWalkShow{0%,34%{opacity:0}36%{opacity:1}92%{opacity:1}97%,100%{opacity:0}}
@keyframes ojMove{0%,42%{transform:translateX(0)}88%,100%{transform:translateX(420px)}}
@keyframes ojBellyS{0%,2%{transform:scaleX(.55)}33%,100%{transform:scaleX(1.95)}}
@keyframes ojBellyW{0%,42%{transform:scaleX(1.95)}88%,100%{transform:scaleX(.55)}}
@keyframes ojBob{0%,100%{transform:translateY(0)}50%{transform:translateY(3px)}}
@keyframes ojBite{0%,100%{transform:rotate(0)}50%{transform:rotate(-38deg)}}
@keyframes ojSwingA{from{transform:rotate(-24deg)}to{transform:rotate(24deg)}}
@keyframes ojSwingB{from{transform:rotate(24deg)}to{transform:rotate(-24deg)}}
@keyframes ojF1{0%,6%{opacity:1}12%,100%{opacity:0}}
@keyframes ojF2{0%,14%{opacity:1}20%,100%{opacity:0}}
@keyframes ojF3{0%,22%{opacity:1}29%,100%{opacity:0}}
@keyframes ojWave{from{transform:skewY(-6deg)}to{transform:skewY(6deg)}}
@keyframes ojC1{0%{opacity:0}2%,32%{opacity:1}34%,100%{opacity:0}}
@keyframes ojC2{0%,33%{opacity:0}35%,41%{opacity:1}43%,100%{opacity:0}}
@keyframes ojC3{0%,42%{opacity:0}45%,95%{opacity:1}98%,100%{opacity:0}}

@media(prefers-reduced-motion:reduce){
  .oj-sitter,.oj-walker,.oj-walk-move,.oj-belly-s,.oj-belly-w,.oj-chin,.oj-bite,.oj-legA,.oj-legB,.oj-armA,.oj-armB,.oj-f1,.oj-f2,.oj-f3,.oj-flag,.oj-cap span{animation:none !important;}
  .oj-sitter{opacity:0;}
  .oj-walker{opacity:1;}
  .oj-walk-move{transform:translateX(420px);}
  .oj-belly-w{transform:scaleX(.55);}
  .oj-cap .c1,.oj-cap .c2{display:none;}
  .oj-cap .c3{opacity:1;}
}
`;

const SKIN = "#f2c9a5";
const SHIRT = "#0e7490";
const PANTS = "#1e3a5f";
const WOOD = "#8b6b4a";

export default function ObesityJourney({ inModal = false, onKnowHow }) {
  return (
    <section className="oj" aria-label="From the dinner table to a healthier weight">
      <style>{CSS}</style>
      <div className="oj-in">
        <h2>From the dinner table to the finish line</h2>
        <p className="oj-sub">Careless eating adds the kilos. A few steps every day take them off.</p>

        <svg viewBox="0 0 700 250" role="img" aria-label="Animation: a man eats and gains weight, then stands up, walks along the line and becomes slim.">
          {/* ground + the line to walk */}
          <line x1="10" y1="224" x2="690" y2="224" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />
          <line x1="250" y1="224" x2="650" y2="224" stroke="#16a34a" strokeWidth="4" strokeDasharray="10 9" strokeLinecap="round" />
          <g className="oj-flag"><line x1="655" y1="224" x2="655" y2="180" stroke="#475569" strokeWidth="3" /><path d="M655 180 L690 190 L655 200 Z" fill="#16a34a" /></g>

          {/* table + food */}
          <rect x="20" y="146" width="130" height="8" rx="3" fill={WOOD} />
          <rect x="30" y="154" width="8" height="70" fill={WOOD} />
          <rect x="132" y="154" width="8" height="70" fill={WOOD} />
          <ellipse cx="85" cy="144" rx="24" ry="5" fill="#e2e8f0" />
          <g className="oj-f1"><circle cx="58" cy="135" r="9" fill="#d97706" /><rect x="49" y="134" width="18" height="3" fill="#7c2d12" /></g>
          <g className="oj-f2"><circle cx="112" cy="137" r="7" fill="#b45309" /><rect x="116" y="132" width="12" height="4" rx="2" fill="#f5f5f4" transform="rotate(-30 116 134)" /></g>
          <g className="oj-f3"><circle cx="85" cy="139" r="8" fill="#f59e0b" /><circle cx="80" cy="137" r="2.5" fill="#dc2626" /></g>

          {/* chair (behind the man, mirrored so he faces the table) */}
          <g transform="translate(232,0) scale(-1,1)">
            <rect x="0" y="152" width="62" height="8" rx="3" fill={WOOD} />
            <rect x="0" y="100" width="8" height="58" rx="3" fill={WOOD} />
            <rect x="3" y="160" width="7" height="64" fill={WOOD} />
            <rect x="52" y="160" width="7" height="64" fill={WOOD} />
          </g>

          {/* SITTING man — eats and gets heavier */}
          <g className="oj-sitter" transform="translate(232,0) scale(-1,1)">
            <line x1="22" y1="150" x2="72" y2="154" stroke={PANTS} strokeWidth="16" strokeLinecap="round" />
            <line x1="72" y1="154" x2="74" y2="218" stroke={PANTS} strokeWidth="14" strokeLinecap="round" />
            <rect x="64" y="214" width="22" height="9" rx="4" fill="#0f172a" />
            <ellipse className="oj-belly-s" cx="22" cy="118" rx="21" ry="36" fill={SHIRT} />
            <g className="oj-chin"><circle cx="30" cy="78" r="16" fill={SKIN} /><circle cx="36" cy="75" r="2" fill="#0f172a" /></g>
            <g className="oj-bite">
              <line x1="28" y1="100" x2="62" y2="122" stroke={SHIRT} strokeWidth="11" strokeLinecap="round" />
              <line x1="62" y1="122" x2="84" y2="140" stroke={SKIN} strokeWidth="9" strokeLinecap="round" />
            </g>
          </g>

          {/* STANDING / WALKING man — gets up, walks the line, becomes slim */}
          <g transform="translate(212,0)">
            <g className="oj-walker">
              <g className="oj-walk-move">
                <rect className="oj-legB" x="-6" y="148" width="12" height="74" rx="6" fill={PANTS} />
                <rect className="oj-armB" x="-5" y="92" width="10" height="50" rx="5" fill={SKIN} />
                <ellipse className="oj-belly-w" cx="0" cy="112" rx="20" ry="38" fill={SHIRT} />
                <circle cx="4" cy="64" r="16" fill={SKIN} />
                <circle cx="10" cy="61" r="2" fill="#0f172a" />
                <rect className="oj-legA" x="-6" y="148" width="12" height="74" rx="6" fill="#274a78" />
                <rect className="oj-armA" x="-5" y="92" width="10" height="50" rx="5" fill="#e5b894" />
              </g>
            </g>
          </g>
        </svg>

        <div className="oj-cap" aria-hidden="true">
          <span className="c1">Eating without care… the weight keeps rising</span>
          <span className="c2">Time to get up!</span>
          <span className="c3">Walk the line. Lighter, healthier, happier.</span>
        </div>

        {onKnowHow
          ? <button type="button" className="oj-btn" onClick={onKnowHow} style={{ border: "none", cursor: "pointer" }}>Know how to lose weight →</button>
          : inModal
            ? <a href="#paths" className="oj-btn">Know how to lose weight →</a>
            : <Link to="/lose-weight" className="oj-btn">Know how to lose weight →</Link>}
      </div>
    </section>
  );
}
