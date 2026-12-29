import LegalLayout from "./LegalLayout";
import SEO from "../../components/SEO";

export default function ShippingPolicy() {
  return (
    <>
      <SEO title="Medicines Delivery Policy" path="/shipping-policy" noindex
        description="Prescription rules, Schedule H and H1 medicines, and delivery terms for We Care 4 'all'." />
      <LegalLayout title="Medicines Delivery & Prescription Policy" lastUpdated="30 December 2026">
        <p>
          We Care 4 "all" coordinates medicine delivery in served areas. We do not replace a
          registered pharmacist or the treating doctor.
        </p>
        <h2>1. Prescription required</h2>
        <p>
          Prescription-only medicines are supplied only after a valid prescription is uploaded
          or issued on a completed consultation, and after pharmacist verification. We may
          refuse an order if the prescription is missing, unclear, expired, or does not match
          the requested medicines.
        </p>
        <h2>2. Schedule H and Schedule H1</h2>
        <p>
          Medicines listed under Schedule H or Schedule H1 of the Drugs and Cosmetics Rules
          are dispensed only against a valid prescription from a registered medical practitioner.
          We do not deliver Schedule H or H1 medicines without that prescription. Antibiotics
          and other restricted drugs follow the same rule.
        </p>
        <h2>3. Delivery</h2>
        <p>
          Delivery is available only in the areas and PIN codes shown at the time of request.
          Our team confirms the medicines, price, and delivery window by phone. Where cash on
          delivery is offered, pay the delivery person only after you receive the medicines
          and the bill.
        </p>
        <h2>4. Returns</h2>
        <p>
          Medicines cannot be returned once delivered, except where the wrong item was supplied
          or the pack is damaged. Contact us on the day of delivery with photos of the pack
          and bill.
        </p>
        <h2>5. Emergencies</h2>
        <p>
          Medicine delivery is not an emergency service. For a medical emergency, call 108.
        </p>
      </LegalLayout>
    </>
  );
}
