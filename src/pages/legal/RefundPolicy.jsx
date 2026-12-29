import LegalLayout from "./LegalLayout";
import SEO from "../../components/SEO";

export default function RefundPolicy() {
  return (
    <>
      <SEO title="Refund & Cancellation Policy" path="/refund-policy" noindex
        description="When We Care 4 'all' refunds consultation, plan, and service payments, including Razorpay and UPI." />
      <LegalLayout title="Refund & Cancellation Policy" lastUpdated="30 December 2026">
        <p>
          This policy explains how cancellations and refunds work for services booked through
          We Care 4 "all". It should be read with our <a href="/terms">Terms & Conditions</a>.
        </p>
        <h2>1. Consultation fees</h2>
        <p>
          If we or the assigned doctor cancel a paid consultation before it takes place, you are
          entitled to a full refund of the amount paid for that appointment. If you cancel,
          eligibility depends on how far in advance you cancel and on the status shown at booking.
        </p>
        <h2>2. How refunds are paid</h2>
        <p>
          Razorpay payments are refunded to the original payment method after admin review.
          Manual UPI or bank-transfer payments are refunded by UPI or NEFT to the account the
          payment came from, after our team verifies the original UTR. Family Plan credits are
          returned to the plan instead of a cash refund when the visit was paid with a credit.
        </p>
        <h2>3. Timing</h2>
        <p>
          Approved refunds are processed within 5–7 working days. Bank or UPI credit may take
          additional time depending on your bank.
        </p>
        <h2>4. Other services</h2>
        <p>
          Home healthcare, physiotherapy, pharmacy, and subscription refunds are reviewed by
          our team against the service status. Contact us with the booking ID if a paid service
          could not be delivered.
        </p>
        <h2>5. Contact</h2>
        <p>
          Write to <a href="mailto:query@wecare4all.in">query@wecare4all.in</a> or call
          +91 90257 86467 with your appointment or order ID.
        </p>
      </LegalLayout>
    </>
  );
}
