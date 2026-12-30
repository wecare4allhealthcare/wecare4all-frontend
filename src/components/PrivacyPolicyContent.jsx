/**
 * PrivacyPolicyContent.jsx — the full Privacy Policy text, shared by the
 * /privacy page (PrivacyPolicy.jsx) and the "read and accept" pop-up
 * (PolicyConsentModal.jsx) so both always show the same words.
 * Edit the policy HERE, and bump POLICY_VERSION in PolicyConsentModal.jsx.
 */
import { PRIVACY_CONTACT as PC } from "../config/privacyContact";

export default function PrivacyPolicyContent() {
  return (
    <>
        <p>
          We Care 4 "all" ("we," "us," "the platform") is a healthcare consultancy and patient
          coordination service. We connect patients with independent, licensed doctors and
          accredited hospitals — we do not provide medical treatment ourselves. This policy
          explains what personal and health information we collect through our website and
          apps, why we collect it, who we share it with, and the choices you have.
        </p>
        <p>
          Because we collect and store your personal data digitally, we are a "Data Fiduciary"
          under India's Digital Personal Data Protection (DPDP) Act, 2023, and this policy is
          written to meet that Act. We ask for your consent, shown on the form itself, before
          we use the information you enter.
        </p>

        <h2>1. Information We Collect</h2>
        <h3>Account information</h3>
        <p>
          When you register, we collect your name, email address, mobile number, and — if you
          choose to provide them — your date of birth, gender, blood group, and address. We
          verify your email or mobile number with a one-time passcode (OTP) at signup and login;
          we do not store passwords for patient accounts logging in this way.
        </p>
        <h3>Health information</h3>
        <p>
          When you book a consultation, you provide information about your symptoms, medical
          history, and the reason for your visit, which we share with the doctor you've chosen
          so they can prepare for your consultation. After a consultation, the treating doctor
          may add notes or a prescription to your record, visible to you and them.
        </p>
        <h3>Care+, home healthcare and service-request forms</h3>
        <p>
          When you ask us to arrange home care, a caregiver, nursing, companion support or a
          weight-management consultation, we collect the name and contact number of the person
          filling the form, the name, age and address of the person who will receive care, an
          emergency contact (name, address and number), their mobility and living arrangement,
          any medical conditions or care instructions you choose to type, and their preferences
          (for example interests and language for companion support). Fields marked as optional
          can be left blank.
        </p>
        <h3>Payment information</h3>
        <p>
          Consultation and service fees are processed through Razorpay, our payment gateway
          partner. We never see or store your card, UPI, or bank account details — Razorpay
          handles that directly and provides us only with a confirmation that a payment
          succeeded, its amount, and a transaction reference. Manual UPI payments are verified
          by our team using the UTR you submit.
        </p>
        <h3>Video consultations</h3>
        <p>
          Video calls take place through ZEGOCLOUD. We do not record consultations by default.
          If a recording is made, it is optional and happens only with the knowledge of the
          people on the call. Consultation records — including notes, prescriptions, files shared
          in the call, and any optional video recording — are securely stored under India's
          Digital Personal Data Protection (DPDP) Act, 2023 and the Telemedicine Practice
          Guidelines. Access to a video room is restricted to the patient, the assigned doctor,
          and at most one invited specialist doctor for that appointment, for a limited time
          window around the scheduled appointment. In-call text chat is processed by ZEGOCLOUD
          for the duration of the consultation. You can access or delete your profile and
          personal data anytime via the <a href="/data-request">Data Request page</a> or Profile Settings.
        </p>
        <h3>Technical information</h3>
        <p>
          Like most websites, our servers automatically log standard technical information
          (browser type, approximate location inferred from IP address, pages visited, and
          timestamps) for security and troubleshooting purposes.
        </p>

        <h2>2. How We Use Your Information</h2>
        <ul>
          <li>To create and manage your account, and verify your identity via OTP</li>
          <li>To connect you with a doctor, hospital, or home healthcare provider you've chosen, and to share the relevant health information you provide with that specific provider for your care</li>
          <li>To process payments for services booked through the platform</li>
          <li>To send appointment confirmations, reminders, and updates by email, SMS, or in-app/push notification</li>
          <li>To respond to support requests and improve the platform based on how it's used</li>
          <li>To meet legal, regulatory, and accounting obligations</li>
        </ul>

        <h2>3. Who We Share Information With</h2>
        <p>
          We share information with the specific doctor, hospital, or home healthcare staff
          assigned to your appointment — only the information relevant to that consultation, and
          only with the provider you're actually seeing. If we refer you to a partner hospital,
          we share the name, contact details, and enquiry message needed for that hospital to
          respond to the referral. We also work with service providers who process data on our
          behalf: Supabase (database and file storage in Mumbai, India), ZEGOCLOUD (video
          consultations), Razorpay (payments), Zoho ZeptoMail (email in India), and ShortcutBills
          (SMS OTP delivery). We do not sell your personal or health information to anyone, for
          any reason.
        </p>

        <h2>4. How Your Information Moves Through Our Team</h2>
        <p>
          Our home care and coordination service is run by people, so your details travel from
          the form you submit to the staff who arrange your care:
        </p>
        <ul>
          <li><strong>Coordination team:</strong> reviews your request, health and care details and address to decide which service and which professional is suitable.</li>
          <li><strong>Assigned doctor, nurse, caregiver or companion:</strong> receives only the care notes and address needed to carry out the visit. Where needed to arrange a visit, a coordinator may pass these details on by phone, a messaging app or a printed or shared sheet. Our staff and caregivers are required to keep this information confidential and not to copy or share it outside active care duties.</li>
          <li><strong>Hospitals and doctors you choose:</strong> for hospital referrals or patients travelling from other states or countries, your clinical information is shared only with the doctors and hospitals involved in your treatment.</li>
        </ul>

        <h2>5. Data Retention</h2>
        <p>
          We keep your account, consultation records, and optional video recordings for as long
          as your account is active, and for a reasonable period afterward to meet legal, tax,
          and medical record-keeping obligations under the DPDP Act, 2023 and the Telemedicine
          Practice Guidelines. You can request access to or deletion of your profile and personal
          data at any time via <a href="/data-request">/data-request</a> or Profile Settings
          (see Section 7); some information may be retained where we're legally required to,
          such as completed transaction records.
        </p>

        <h2>6. Security</h2>
        <p>
          We use encrypted connections (HTTPS) throughout the platform, OTP-based verification
          rather than long-lived passwords for patients, and access controls that restrict who on
          our team — and which provider — can see any given piece of your information. No system
          is perfectly secure, and we encourage you to keep your OTP and account details private
          and to log out on shared devices. Our primary database and file storage are hosted in
          India (Mumbai region).
        </p>

        <h2>7. Your Rights</h2>
        <p>You can, at any time:</p>
        <ul>
          <li><strong>Access:</strong> receive a summary of the personal information we hold about you, through your account dashboard or on request</li>
          <li><strong>Correction:</strong> have inaccurate addresses, phone numbers or medical details corrected</li>
          <li><strong>Erasure:</strong> ask us to delete your personal data. On a valid request we delete it from our systems and records and ask the staff and providers who received it to delete their copies, except where the law requires us to keep it (for example financial and tax records)</li>
          <li><strong>Withdraw consent:</strong> you can withdraw consent at any time. Withdrawing consent or asking for deletion may mean we can no longer provide the related service</li>
          <li><strong>Marketing:</strong> consent to promotional messages is always separate and optional, and never a condition of using our services</li>
        </ul>
        <p>
          To exercise any of these, use our <a href="/data-request">Data Request page</a> or contact
          our Grievance Redressal Officer (Section 10). We may need to verify your identity first,
          for example by calling your registered number. We aim to acknowledge and respond to
          privacy grievances within 7 working days.
        </p>

        <h2>8. Children's Information</h2>
        <p>
          Our services are intended for use by adults booking care for themselves or, where
          appropriate, on behalf of a minor under their guardianship. We do not knowingly collect
          information directly from children without the involvement of a parent or guardian.
        </p>

        <h2>9. Cookies and Similar Technologies</h2>
        <p>
          We use minimal, functional browser storage (such as keeping you logged in between
          visits) rather than third-party advertising trackers. Some embedded widgets on our
          public pages (such as a reviews widget) may set their own cookies under their own
          privacy practices, independent of us. Optional analytics cookies, Google Tag Manager,
          and first-party conversion events are switched on only if you press "Accept" on our
          cookie banner. See our <a href="/cookie-policy">Cookie Policy</a>.
        </p>

        <h2>10. Nodal Officer (Grievance Redressal Officer) and Contact</h2>
        <p>
          For any privacy question, complaint, consent withdrawal or erasure request, contact our
          designated officer. You can also use the <a href="/data-request">Data Request page</a>.
        </p>
        <ul>
          {PC.officerName && <li><strong>Name:</strong> {PC.officerName}</li>}
          <li><strong>Designation:</strong> {PC.designation}</li>
          <li><strong>Company:</strong> {PC.company}</li>
          <li><strong>Email:</strong> <a href={`mailto:${PC.email}`}>{PC.email}</a></li>
          <li><strong>Phone:</strong> <a href={PC.phoneHref}>{PC.phone}</a></li>
          <li><strong>Address:</strong> {PC.address}</li>
        </ul>
        <p>
          You can also reach us through our <a href="/contact">Contact page</a>. We aim to
          respond to privacy complaints within 7 working days. If we cannot resolve your
          complaint, you may approach the Data Protection Board of India as provided under the Act.
        </p>

        <h2>11. Changes to This Policy</h2>
        <p>
          We may update this policy from time to time as our services evolve. We'll update the
          "Last updated" date above when we do, and material changes will be communicated through
          the platform.
        </p>
          </>
  );
}
