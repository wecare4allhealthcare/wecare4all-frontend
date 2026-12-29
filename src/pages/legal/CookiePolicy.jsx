import LegalLayout from "./LegalLayout";
import SEO from "../../components/SEO";

export default function CookiePolicy() {
  return (
    <>
      <SEO title="Cookie Policy" path="/cookie-policy" noindex
        description="How We Care 4 'all' uses cookies, local storage, and analytics consent." />
      <LegalLayout title="Cookie Policy" lastUpdated="30 December 2026">
        <p>
          This page explains the cookies and similar browser storage used on wecare4all.in.
          It supplements our <a href="/privacy">Privacy Policy</a>.
        </p>
        <h2>1. Essential storage</h2>
        <p>
          We store your login session, language choice, and cookie-consent decision in your
          browser so the site can keep you signed in and remember your preferences. These
          are required for the service to work.
        </p>
        <h2>2. Analytics cookies</h2>
        <p>
          Google Analytics and Google Tag Manager load only after you press Accept on the
          cookie banner. If you Decline, analytics cookies stay off. First-party conversion
          events such as booking clicks are also sent only after you accept.
        </p>
        <h2>3. Third-party widgets</h2>
        <p>
          Payment checkout (Razorpay) and video consultation (ZEGOCLOUD) may set their own
          technical cookies when you use those features. Review widgets on public pages may
          also set cookies under their own policies.
        </p>
        <h2>4. Changing your choice</h2>
        <p>
          Clear site data for wecare4all.in in your browser to see the cookie banner again
          and change your decision.
        </p>
      </LegalLayout>
    </>
  );
}
