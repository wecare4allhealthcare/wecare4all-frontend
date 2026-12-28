import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import SEO, { breadcrumbJsonLd } from "../../components/SEO";
import { showToast } from "../../components/Toast";
import { trackAppointmentBook, trackEnquirySubmit, trackEvent } from "../../utils/analytics";

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

function asFileArray(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof FileList !== "undefined" && value instanceof FileList) return Array.from(value);
  return [];
}

function apiErrorMessage(json, fallback) {
  if (!json) return fallback;
  if (typeof json.detail === "string") return json.detail;
  if (Array.isArray(json.detail) && json.detail[0]?.msg) return json.detail[0].msg;
  return fallback;
}

export default function SecondOpinion() {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState([]);
  const [form, setForm] = useState({ full_name: "", mobile: "", email: "", city: "", concern: "", doctor_id: "" });
  const [files, setFiles] = useState([]);
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [verifyToken, setVerifyToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [done, setDone] = useState(false);
  const busyBtn = { opacity: 0.6, cursor: "not-allowed" };
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API}/doctors?page=1&page_size=50`);
        const json = await res.json();
        setDoctors(json.doctors || []);
      } catch { setDoctors([]); }
    })();
  }, []);

  const sendOtp = async () => {
    if (otpSending || otpVerifying || loading) return;
    if (!form.mobile.trim()) { showToast("Enter your mobile number first.", "error"); return; }
    setOtpSending(true);
    try {
      const res = await fetch(`${API}/auth/send-sms-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile: form.mobile.replace(/\D/g, ""), country_code: "+91" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.detail || "Couldn't send OTP");
      setOtpSent(true);
      showToast("OTP sent to your mobile.", "success");
    } catch (ex) { showToast(ex.message, "error"); }
    finally { setOtpSending(false); }
  };

  const verifyOtp = async () => {
    if (otpSending || otpVerifying || loading) return;
    setOtpVerifying(true);
    try {
      const res = await fetch(`${API}/auth/verify-mobile-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile: form.mobile.replace(/\D/g, ""), country_code: "+91", otp: otp.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.detail || "OTP verification failed");
      setVerifyToken(json.verify_token);
      showToast("Mobile number verified.", "success");
    } catch (ex) { showToast(ex.message, "error"); }
    finally { setOtpVerifying(false); }
  };

  const submitEnquiry = async (withAppointment) => {
    if (loading || otpSending || otpVerifying) return;
    setLoading(true);
    if (!form.full_name.trim() || !form.mobile.trim()) {
      showToast("Name and mobile number are required.", "error");
      setLoading(false);
      return;
    }
    if (withAppointment && !verifyToken) {
      showToast("Please verify your mobile number with OTP before confirming the appointment.", "error");
      setLoading(false);
      return;
    }
    try {
      let appointmentId = "";
      if (withAppointment) {
        if (!form.doctor_id) { showToast("Please choose a specialist.", "error"); setLoading(false); return; }
        const now = new Date();
        const bookRes = await fetch(`${API}/appointments/book`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            doctor_id: form.doctor_id,
            appointment_date: now.toISOString().slice(0, 10),
            appointment_time: `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`,
            appointment_type: "video",
            patient_name: form.full_name,
            patient_email: form.email || "no-email-provided@wecare4all.in",
            patient_mobile: form.mobile,
            symptoms: form.concern || "Second opinion request",
          }),
        });
        const bookJson = await bookRes.json();
        if (!bookRes.ok) throw new Error(bookJson.detail || "Couldn't book the appointment");
        appointmentId = bookJson.appointment_id;
        trackAppointmentBook("second-opinion");
      }

      const selectedFiles = asFileArray(files);
      const uploadedFilePaths = [];
      for (const file of selectedFiles) {
        const fd = new FormData();
        fd.append("file", file);
        const up = await fetch(`${API}/second-opinion/upload`, { method: "POST", body: fd });
        const uj = await up.json().catch(() => ({}));
        if (!up.ok) throw new Error(apiErrorMessage(uj, "Couldn't upload a report. Please try again."));
        if (uj.path) uploadedFilePaths.push(uj.path);
      }

      const payload = {
        full_name: form.full_name,
        mobile: form.mobile,
        email: form.email || null,
        city: form.city || null,
        concern: form.concern || null,
        doctor_id: form.doctor_id || null,
        appointment_id: appointmentId || null,
        verify_token: verifyToken || null,
        files: Array.isArray(uploadedFilePaths) ? uploadedFilePaths : [],
      };

      const enquiryPath = withAppointment ? "/second-opinion/book" : "/second-opinion/enquiry";
      const res = await fetch(`${API}${enquiryPath}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(apiErrorMessage(json, "Couldn't submit"));
      trackEnquirySubmit("second-opinion");
      trackEvent("second_opinion_submit", { booked: !!appointmentId });
      setDone(true);
      if (appointmentId) {
        const feeDoc = doctors.find((d) => d.id === form.doctor_id);
        if (feeDoc?.consultation_fee > 0) navigate(`/patient/payment/${appointmentId}`);
      }
    } catch (ex) {
      showToast(ex.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const inp = { width: "100%", border: "1.5px solid var(--wc-border)", borderRadius: 9, padding: "10px 12px", fontFamily: "'Inter',sans-serif", marginBottom: 10 };

  return (
    <div style={{ background: "#f0f6fc" }}>
      <SEO title="Second Opinion from Verified Specialists"
        description="Upload your medical reports and previous prescriptions, then get a second opinion from a verified specialist through We Care 4 'all'."
        path="/second-opinion"
        jsonLd={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Second Opinion", path: "/second-opinion" }])} />

      <section style={{ background: "linear-gradient(135deg,var(--wc-navy-deepest),var(--wc-navy))", padding: "48px 20px 56px" }}>
        <div style={{ maxWidth: 860, margin: "0 auto" }}>
          <p style={{ color: "var(--wc-green-pale)", fontFamily: "'Inter',sans-serif", fontWeight: 700, letterSpacing: 1, fontSize: 12 }}>SECOND OPINION</p>
          <h1 style={{ fontFamily: "'Manrope',sans-serif", color: "#fff", fontSize: "clamp(28px,4vw,44px)", margin: "8px 0 12px" }}>
            Get a clear second opinion before you decide.
          </h1>
          <p style={{ color: "rgba(255,255,255,.72)", fontFamily: "'Inter',sans-serif", lineHeight: 1.7, maxWidth: 640 }}>
            Share your existing reports and previous prescriptions. A verified specialist can review them with you.
            You can send a quick enquiry without creating an account, or book a consultation after verifying your mobile number.
          </p>
        </div>
      </section>

      <section style={{ maxWidth: 860, margin: "0 auto", padding: "28px 20px 70px" }}>
        {done ? (
          <div style={{ background: "#fff", borderRadius: 16, padding: 32, textAlign: "center" }}>
            <h2 style={{ fontFamily: "'Manrope',sans-serif", color: "var(--wc-navy)" }}>Request received</h2>
            <p style={{ fontFamily: "'Inter',sans-serif", color: "var(--wc-muted)" }}>Our care team will review your reports and contact you.</p>
            <Link to="/doctors">Browse specialists</Link>
          </div>
        ) : (
          <div style={{ background: "#fff", border: "1px solid var(--wc-border)", borderRadius: 16, padding: 24 }}>
            <input style={inp} placeholder="Full name *" value={form.full_name} onChange={(e) => set("full_name", e.target.value)} />
            <input style={inp} placeholder="Mobile number *" value={form.mobile} onChange={(e) => set("mobile", e.target.value)} />
            <input style={inp} placeholder="Email (optional)" value={form.email} onChange={(e) => set("email", e.target.value)} />
            <input style={inp} placeholder="City" value={form.city} onChange={(e) => set("city", e.target.value)} />
            <textarea style={{ ...inp, minHeight: 90 }} placeholder="Describe the diagnosis or decision you want reviewed"
              value={form.concern} onChange={(e) => set("concern", e.target.value)} />

            <label style={{ display: "block", fontFamily: "'Inter',sans-serif", fontSize: 13, fontWeight: 700, marginBottom: 6 }}>
              Upload reports and previous prescriptions (PDF or images)
            </label>
            <input type="file" multiple accept=".pdf,image/jpeg,image/png,image/webp"
              onChange={(e) => setFiles(asFileArray(e.target.files))} style={{ marginBottom: 14 }} />

            <label style={{ display: "block", fontFamily: "'Inter',sans-serif", fontSize: 13, fontWeight: 700, marginBottom: 6 }}>
              Specialist for a booked consultation (optional for a quick enquiry)
            </label>
            <select style={inp} value={form.doctor_id} onChange={(e) => set("doctor_id", e.target.value)}>
              <option value="">Select a specialist</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>{d.full_name} · {d.specialization}</option>
              ))}
            </select>

            <div style={{ background: "var(--wc-warm-white)", borderRadius: 12, padding: 14, marginBottom: 14 }}>
              <p style={{ fontFamily: "'Inter',sans-serif", fontSize: 13, margin: "0 0 8px", fontWeight: 700 }}>
                Mobile verification (required to confirm an appointment)
              </p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button type="button" onClick={sendOtp} disabled={otpSending || otpVerifying || loading}
                  style={{ padding: "8px 14px", borderRadius: 8, border: "none", background: "var(--wc-navy)", color: "#fff",
                    cursor: (otpSending || otpVerifying || loading) ? "not-allowed" : "pointer",
                    opacity: (otpSending || otpVerifying || loading) ? 0.6 : 1 }}>
                  {otpSending ? "Sending..." : otpSent ? "Resend OTP" : "Send OTP"}
                </button>
                <input value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="4-digit OTP"
                  style={{ ...inp, width: 140, marginBottom: 0 }} />
                <button type="button" onClick={verifyOtp} disabled={otpSending || otpVerifying || loading}
                  style={{ padding: "8px 14px", borderRadius: 8, border: "none", background: "var(--wc-green)", color: "#fff",
                    cursor: (otpSending || otpVerifying || loading) ? "not-allowed" : "pointer",
                    opacity: (otpSending || otpVerifying || loading) ? 0.6 : 1 }}>
                  {otpVerifying ? "Verifying..." : "Verify OTP"}
                </button>
                {verifyToken && <span style={{ color: "#15803d", fontWeight: 700, alignSelf: "center" }}>Verified</span>}
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button type="button" disabled={loading} onClick={() => submitEnquiry(false)}
                style={{ flex: 1, minWidth: 180, padding: 13, borderRadius: 9, border: "1.5px solid var(--wc-navy)", background: "#fff",
                  color: "var(--wc-navy)", fontWeight: 700, cursor: loading ? "not-allowed" : "pointer", ...(loading ? busyBtn : {}) }}>
                {loading ? "Submitting..." : "Send quick enquiry"}
              </button>
              <button type="button" disabled={loading} onClick={() => submitEnquiry(true)}
                style={{ flex: 1, minWidth: 180, padding: 13, borderRadius: 9, border: "none",
                  background: "linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))", color: "#fff", fontWeight: 700,
                  cursor: loading ? "not-allowed" : "pointer", ...(loading ? busyBtn : {}) }}>
                {loading ? "Booking..." : "Verify & book consultation"}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
