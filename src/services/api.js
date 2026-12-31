import axios from "axios";
import { isRetryableMethod, isTransientStatus } from "../utils/fetchRetry";
import { logoutIfSessionInvalid } from "../utils/sessionGuard";
const BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";
// Render free-tier backend can take up to ~50s to wake from sleep after
// 15 min idle. 15s was too short and caused every action (login, OTP,
// enquiry submit, saves) to time out with a generic error whenever the
// backend was asleep — not a real failure in each feature individually.
// 60s covers the worst-case cold start; once the backend is on a paid
// plan (no sleep), this can be brought back down if desired.
const api = axios.create({ baseURL: BASE, timeout: 60000 });
api.interceptors.request.use(cfg => {
  const t = localStorage.getItem("wc4a_token");
  // Keep a caller-supplied token (password-reset, OTP proof) instead of
  // overwriting it with a leftover session token.
  if (t && !cfg.headers.Authorization) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

api.interceptors.response.use(r => r, async err => {
  const cfg = err.config || {};
  const status = err.response?.status;
  const transient = !err.response || isTransientStatus(status) || err.code === "ECONNABORTED";
  cfg.__retryCount = cfg.__retryCount || 0;
  if (transient && isRetryableMethod(cfg) && cfg.__retryCount < 2) {
    cfg.__retryCount += 1;
    await sleep(400 * 2 ** (cfg.__retryCount - 1));
    return api(cfg);
  }
  // Confirm a 401 with /auth/me before clearing the session. Network
  // errors, timeouts, and 5xx must never log the user out.
  if (status === 401 && !window.location.pathname.includes("login")) {
    await logoutIfSessionInvalid(() => {
      const path = window.location.pathname;
      const portal = localStorage.getItem("wc4a_login_portal");
      const staff =
        path.startsWith("/doctor") ? "doctor" :
        path.startsWith("/physiotherapist") ? "physiotherapist" :
        path.startsWith("/admin") ? "admin" :
        path.startsWith("/hospital/") ? "hospital" :
        path.startsWith("/lab") ? "lab" :
        path.startsWith("/company") ? "company" :
        portal === "employee" || portal === "company" ? portal :
        null;
      const params = new URLSearchParams();
      if (staff) params.set("staff", staff);
      params.set("redirect", path);
      window.location.href = `/login?${params.toString()}`;
    });
  }
  return Promise.reject(err);
});
export const authAPI = {
  sendEmailOTP:   (email, portal="patient")      => api.post("/auth/send-email-otp",   { email, portal }),
  verifyEmailOTP: (email, otp, portal="patient", consentAccepted=false, facilitationConsentAccepted=false) => api.post("/auth/verify-email-otp", { email, otp, portal, consent_accepted: consentAccepted, facilitation_consent_accepted: facilitationConsentAccepted }),
  sendSMSOTP:     (mobile, cc, portal="patient")      => api.post("/auth/send-sms-otp",   { mobile, country_code: cc, portal }),
  verifySMSOTP:   (mobile, cc, otp, portal="patient", consentAccepted=false, facilitationConsentAccepted=false) => api.post("/auth/verify-sms-otp", { mobile, country_code: cc, otp, portal, consent_accepted: consentAccepted, facilitation_consent_accepted: facilitationConsentAccepted }),
  doctorLogin:    (email, password)    => api.post("/auth/doctor-login",     { email, password }),
  physioLogin:    (email, password)    => api.post("/auth/physio-login",     { email, password }),
  hospitalLogin:  (email, password)    => api.post("/auth/hospital-login",   { email, password }),
  adminLogin:     (email, password)    => api.post("/auth/admin-login",      { email, password }),
  patientIdLogin: (patient_id, password) => api.post("/company/employee-login", { patient_id, password }),
  resetPassword:  (newPassword, resetToken) => api.post("/auth/reset-password", { new_password: newPassword }, { headers: { Authorization: `Bearer ${resetToken}` } }),
  staffForgotSend:   (payload) => api.post("/auth/staff-forgot-password/send-otp", payload),
  staffForgotVerify: (payload) => api.post("/auth/staff-forgot-password/verify-otp", payload),
  forgotId:          (email) => api.post("/auth/forgot-id", { email }),
  verify2FALogin: (preAuthToken, code) => api.post("/auth/2fa/verify-login", { pre_auth_token: preAuthToken, code }),
};
export default api;
