import LegalLayout from "./LegalLayout";
import SEO from "../../components/SEO";
import PrivacyPolicyContent from "../../components/PrivacyPolicyContent";

export default function PrivacyPolicy() {
  return (
    <>
      <SEO title="Privacy Policy" path="/privacy" noindex
        description="How We Care 4 'all' collects, uses, and protects your personal and health information." />
      <LegalLayout title="Privacy Policy" lastUpdated="30 December 2026 — records">
        <PrivacyPolicyContent />
      </LegalLayout>
    </>
  );
}
