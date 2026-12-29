import { useId } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

// Short, visible guide section placed near the bottom of public pages.
// items: [{ title, text, link?: { to, label } }]
// The copy is English-only, so it is hidden in other UI languages.
const CSS = `
.seo-guide{background:#fff;border-top:1px solid var(--wc-border);padding:44px 20px;font-family:'Inter',sans-serif;}
.seo-guide *{box-sizing:border-box;}
.seo-guide-in{max-width:1100px;margin:0 auto;}
.seo-guide h2{font-family:'Manrope',sans-serif;font-size:clamp(20px,2.6vw,26px);font-weight:700;color:var(--wc-navy);line-height:1.25;margin:0 0 22px;}
.seo-guide-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr));gap:22px 28px;}
.seo-guide h3{font-family:'Manrope',sans-serif;font-size:16px;font-weight:700;color:var(--wc-navy);line-height:1.35;margin:0 0 8px;}
.seo-guide p{font-family:'Inter',sans-serif;font-size:14px;line-height:1.7;color:var(--wc-muted);margin:0;}
.seo-guide .seo-guide-link{display:inline-block;margin-top:10px;font-size:13.5px;font-weight:600;color:var(--wc-navy);text-decoration:underline;text-underline-offset:3px;}
.seo-guide .seo-guide-link:hover{color:var(--wc-teal);}
@media(max-width:600px){.seo-guide{padding:32px 16px;}}
`;

export default function SeoGuide({ heading, items, maxWidth }) {
  const { i18n } = useTranslation();
  const headingId = useId();
  const lang = i18n?.language || "en";
  if (!lang.toLowerCase().startsWith("en")) return null;

  return (
    <section className="seo-guide" aria-labelledby={headingId}>
      <style>{CSS}</style>
      <div className="seo-guide-in" style={maxWidth ? { maxWidth } : undefined}>
        <h2 id={headingId}>{heading}</h2>
        <div className="seo-guide-grid">
          {items.map(({ title, text, link }) => (
            <div key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
              {link && <Link className="seo-guide-link" to={link.to}>{link.label}</Link>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
