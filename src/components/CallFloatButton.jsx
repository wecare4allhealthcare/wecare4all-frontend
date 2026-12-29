/**
 * CallFloatButton.jsx — floating "Call us" button, direct tel: link.
 *
 * SIMPLIFIED (Aug 2026, this pass — "let that button be Chat with us
 * and Call us"): this used to be a single icon-only circle (📞, no
 * label) that expanded into a small panel with "Call Now" and
 * "WhatsApp Us" options on click. Now that WhatsAppFloatButton.jsx is
 * its own always-visible, clearly-labeled button, the WhatsApp option
 * inside this panel became a duplicate entry point for the same
 * action — and the icon-only collapsed state had the same "person
 * doesn't know what it does" problem WhatsAppFloatButton just got
 * fixed for. Simplified to match: a single pill with the phone icon
 * and the words "Call us" always visible, a direct tel: link with no
 * extra tap needed to see what it does or to act on it.
 *
 * Layout: rendered together with WhatsAppFloatButton in one flex
 * container (see Layout.jsx) anchored bottom-right, to the LEFT of
 * FloatingFAQ's circle — flexDirection:row-reverse + gap so the two
 * pills space themselves out based on real rendered width.
 */
import { useTranslation } from "react-i18next";
import { trackPhoneClick } from "../utils/analytics";

const PHONE_TEL = "+919025786467";
const AMBULANCE_TEL = "108"; // India's emergency ambulance number

export default function CallFloatButton() {
  const { t } = useTranslation();
  const ambulanceLabel = t("emergencyCall.ariaLabel", "Call emergency ambulance {{number}}", { number: AMBULANCE_TEL });

  return (
    <>
      <style>{`
        @keyframes callPulse {
          0%   { box-shadow: 0 0 0 0 rgba(91,158,50,.45); }
          70%  { box-shadow: 0 0 0 12px rgba(91,158,50,0); }
          100% { box-shadow: 0 0 0 0 rgba(91,158,50,0); }
        }
        .call-float-btn { animation: callPulse 2.6s ease-in-out infinite; }
        .call-float-btn:hover { transform: translateY(-2px); }
        .call-float-label { display:inline; }
        @media (max-width:379px){
          .call-float-btn{ padding:0!important; width:52px!important; justify-content:center!important; }
          .call-float-label{ display:none; }
        }
        /* --wc-cookie-offset is set by CookieConsentBanner while it shows,
           so the ambulance button stays above it.
           Wide screens: in the same row, left of the WhatsApp pill. */
        :root { --wc-ambulance-bottom: max(96px, calc(var(--wc-cookie-offset, 0px) + 12px)); }
        .ambulance-float-btn {
          order: 1; display: inline-flex; align-items: center; justify-content: center; gap: 8px;
          height: 52px; border-radius: 999px; padding: 0 20px 0 16px;
          background: #b91c1c; color: #fff; border: 2px solid #fff;
          box-shadow: 0 6px 20px rgba(185,28,28,.4);
          font-family: 'Inter',sans-serif; font-size: 14px; font-weight: 700;
          text-decoration: none; white-space: nowrap; transition: transform .2s ease;
          transform: translateY(calc(-1 * var(--wc-cookie-offset, 0px)));
        }
        .ambulance-float-btn:hover { background: #991b1b; }
        .ambulance-float-icon { font-size: 20px; line-height: 1; }
        /* Narrow screens: own row above "Call us", leaving the left
           column free for the install button. The partner hospitals
           pill moves up one row to make space. */
        @media (max-width:899px){
          .ambulance-float-btn {
            position: fixed; right: 20px; bottom: var(--wc-ambulance-bottom); transform: none;
            height: 48px; padding: 0 16px 0 12px; gap: 6px; font-size: 13.5px;
            max-width: calc(100vw - 104px);
          }
          .ambulance-float-label { overflow: hidden; text-overflow: ellipsis; }
          .php-wrap { bottom: calc(var(--wc-ambulance-bottom) + 60px) !important; }
          .php-list { max-height: max(120px, min(320px, calc(100vh - var(--wc-ambulance-bottom) - 200px))) !important; }
        }
        @media (prefers-reduced-motion:reduce){ .ambulance-float-btn{ transition:none; } }
      `}</style>

      <a
        href={`tel:${PHONE_TEL}`}
        onClick={() => trackPhoneClick("float")}
        className="call-float-btn"
        aria-label="Call us — +91 90257 86467"
        title="Call us — +91 90257 86467"
        style={{
          display: "inline-flex", alignItems: "center", gap: "8px",
          height: "52px", borderRadius: "999px", padding: "0 20px 0 16px",
          background: "linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))",
          boxShadow: "0 6px 20px rgba(91,158,50,.4)",
          textDecoration: "none", transition: "transform .2s ease", whiteSpace: "nowrap",
        }}
      >
        <span style={{ fontSize: "20px" }} aria-hidden="true">📞</span>
        <span className="call-float-label" style={{
          fontFamily: "'Inter',sans-serif", fontSize: "14px", fontWeight: 700, color: "#fff",
        }}>Call us</span>
      </a>

      <a
        href={`tel:${AMBULANCE_TEL}`}
        className="ambulance-float-btn"
        aria-label={ambulanceLabel}
        title={ambulanceLabel}
      >
        <span className="ambulance-float-icon" aria-hidden="true">🚑</span>
        <span className="ambulance-float-label">
          {t("emergencyCall.label", "Ambulance {{number}}", { number: AMBULANCE_TEL })}
        </span>
      </a>
    </>
  );
}
