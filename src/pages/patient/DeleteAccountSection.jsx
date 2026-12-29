/**
 * DeleteAccountSection.jsx — self-service account deletion on the patient
 * profile page. Rendered outside the profile <form>. Backed by
 * /account/* in app/routes/account_deletion.py.
 */
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../context/AuthContext";
import { showToast } from "../../components/Toast";

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

const CSS = `
.da{margin-top:28px;border-color:#fecaca;}
.da .pp-sec{color:#b91c1c;border-bottom-color:#fecaca;}
.da-text{font-family:'Inter',sans-serif;font-size:13px;color:#475569;line-height:1.6;margin:0 0 12px;overflow-wrap:anywhere;}
.da-list{font-family:'Inter',sans-serif;font-size:13px;color:#475569;line-height:1.6;margin:0 0 14px;padding-left:20px;}
.da-box{border-radius:10px;padding:12px 14px;margin:0 0 14px;font-size:13px;line-height:1.55;}
.da-box.err{background:#fef2f2;border:1px solid #fecaca;color:#b91c1c;}
.da-box.warn{background:#fffbeb;border:1px solid #fde68a;color:#92400e;}
.da-box a,.da-text a{color:var(--wc-green-dark);font-weight:600;text-decoration:underline;}
.da-field{margin-bottom:14px;max-width:420px;}
.da-actions{display:flex;flex-direction:column;gap:10px;margin-top:16px;}
.da-btn{font-family:'Inter',sans-serif;font-weight:700;font-size:13.5px;padding:11px 22px;
  border-radius:9px;cursor:pointer;width:100%;border:1.5px solid transparent;}
.da-btn:disabled{opacity:.55;cursor:not-allowed;}
.da-btn.outline{background:#fff;color:#b91c1c;border-color:#fca5a5;}
.da-btn.danger{background:#dc2626;color:#fff;}
.da-btn.plain{background:#f1f5f9;color:#334155;}
.da-btn.navy{background:var(--wc-navy);color:#fff;}
@media(min-width:560px){
  .da-actions{flex-direction:row;flex-wrap:wrap;}
  .da-btn{width:auto;}
}
`;

async function call(path, body) {
  const headers = { Authorization: `Bearer ${localStorage.getItem("wc4a_token")}` };
  const opts = { headers };
  if (body !== undefined) {
    opts.method = "POST";
    headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(`${API}/account${path}`, opts);
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(typeof json.detail === "string" ? json.detail : "");
    err.status = res.status;
    throw err;
  }
  return json;
}

export default function DeleteAccountSection({ hasPassword }) {
  const { t } = useTranslation();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [confirm, setConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [err, setErr] = useState("");
  const [reload, setReload] = useState(0);

  const fallback = t("deleteAccount.networkError", "Couldn't reach the server. Please try again.");

  useEffect(() => {
    if (!open) return undefined;
    let active = true;
    setLoading(true);
    setStatus(null);
    call("/deletion-status")
      .then((json) => { if (active) setStatus(json); })
      .catch((e) => { if (active) setErr(e.status && e.message ? e.message : fallback); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
    // hasPassword: setting a first password above switches the re-auth method.
  }, [open, hasPassword, reload]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const reset = () => {
    setOpen(false); setStatus(null); setPassword(""); setOtp(""); setConfirm(""); setErr("");
  };

  const showError = (e) => {
    setErr(e.status && e.message ? e.message : fallback);
    if (e.status === 409) setReload((n) => n + 1);
  };

  const sendOtp = async () => {
    setErr(""); setSending(true);
    try {
      await call("/delete/send-otp", {});
      setOtpSent(true); setOtp(""); setCooldown(60);
    } catch (e) { showError(e); }
    finally { setSending(false); }
  };

  const phrase = status?.confirmation_phrase || "DELETE";
  const usePassword = status?.reauth_method === "password";
  const ready = confirm.trim() === phrase && (usePassword ? !!password : otp.length === 6);

  const submit = async (e) => {
    e.preventDefault();
    if (!ready || deleting) return;
    setErr(""); setDeleting(true);
    try {
      await call("/delete", {
        confirmation: confirm.trim(),
        ...(usePassword ? { current_password: password } : { otp }),
      });
    } catch (ex) {
      showError(ex); setDeleting(false);
      return;
    }
    try { sessionStorage.removeItem("wc4a_show_password_setup"); } catch { /* storage unavailable */ }
    logout();
    navigate("/", { replace: true });
    showToast(t("deleteAccount.done", "Your account has been deleted."), "success");
  };

  return (
    <section className="pp-card da" id="delete-account" aria-labelledby="da-title">
      <style>{CSS}</style>
      <p className="pp-sec" id="da-title">{t("deleteAccount.title", "Delete Account")}</p>
      <p className="da-text">
        {t("deleteAccount.intro", "Permanently delete your account and personal data. This can't be undone.")}
      </p>

      {!open ? (
        <button type="button" className="da-btn outline" onClick={() => setOpen(true)}>
          {t("deleteAccount.start", "Delete my account")}
        </button>
      ) : (
        <>
          {loading && <p className="da-text" role="status">{t("deleteAccount.checking", "Checking your account…")}</p>}

          {status && !status.can_delete && (
            <div className="da-box warn" role="alert">
              <strong>{t("deleteAccount.blocked", "Your account can't be deleted yet.")}</strong>
              <ul style={{ margin: "6px 0", paddingLeft: 20 }}>
                {status.blockers.map((b) => <li key={b.message}>{b.message}</li>)}
              </ul>
              <Link to="/contact">{t("deleteAccount.contactSupport", "Contact support")}</Link>
            </div>
          )}

          {status?.can_delete && (
            <form onSubmit={submit}>
              <ul className="da-list">
                <li>{t("deleteAccount.what1", "Your profile, health profile, family members, uploaded documents, reports, chats and notifications will be deleted.")}</li>
                <li>{t("deleteAccount.what2", "Unpaid upcoming bookings will be cancelled and you'll be signed out on all devices.")}</li>
                <li>{t("deleteAccount.what3", "Payment records and records of completed services are kept for legal and tax reasons, with your personal details removed.")}</li>
              </ul>
              <p className="da-text">
                {t("deleteAccount.backup", "Download any prescriptions or reports you want to keep before continuing.")}{" "}
                <Link to="/privacy">{t("deleteAccount.privacy", "Privacy Policy")}</Link>
              </p>
              {status.has_active_plan && (
                <div className="da-box warn">
                  {t("deleteAccount.activePlan", "You have an active health plan. Deleting your account ends your access to any remaining consultations.")}
                </div>
              )}

              {usePassword ? (
                <div className="da-field">
                  <label className="pp-lbl" htmlFor="da-password">{t("passwordChange.currentLabel", "Current Password")}</label>
                  <input id="da-password" type="password" className="pp-inp" autoComplete="current-password"
                    value={password} onChange={(e) => setPassword(e.target.value)} disabled={deleting} />
                </div>
              ) : (
                <div className="da-field">
                  <p className="da-text">
                    {otpSent
                      ? t("deleteAccount.otpSentTo", "We sent a 6-digit code to")
                      : t("deleteAccount.otpWillSend", "To confirm it's you, we'll send a 6-digit code to")}{" "}
                    <strong>{status.otp_destination}</strong>
                  </p>
                  {otpSent && (
                    <div style={{ marginBottom: 10 }}>
                      <label className="pp-lbl" htmlFor="da-otp">{t("deleteAccount.otpLabel", "Verification code")}</label>
                      <input id="da-otp" className="pp-inp" inputMode="numeric" autoComplete="one-time-code"
                        placeholder="000000" value={otp} disabled={deleting}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} />
                    </div>
                  )}
                  <button type="button" className="da-btn navy" onClick={sendOtp} disabled={sending || deleting || cooldown > 0}>
                    {sending ? t("deleteAccount.sending", "Sending…")
                      : otpSent ? `${t("deleteAccount.resend", "Resend code")}${cooldown > 0 ? ` (${cooldown}s)` : ""}`
                      : t("deleteAccount.sendCode", "Send code")}
                  </button>
                </div>
              )}

              <div className="da-field">
                <label className="pp-lbl" htmlFor="da-confirm">
                  {t("deleteAccount.typeToConfirm", "Type this word to confirm:")} <strong>{phrase}</strong>
                </label>
                <input id="da-confirm" className="pp-inp" autoComplete="off" autoCapitalize="characters" spellCheck={false}
                  placeholder={phrase} value={confirm} onChange={(e) => setConfirm(e.target.value)} disabled={deleting} />
              </div>

              {err && <div className="da-box err" role="alert">⚠ {err}</div>}
              <div className="da-actions">
                <button type="submit" className="da-btn danger" disabled={!ready || deleting}>
                  {deleting ? t("deleteAccount.deleting", "Deleting…") : t("deleteAccount.confirmBtn", "Permanently delete account")}
                </button>
                <button type="button" className="da-btn plain" onClick={reset} disabled={deleting}>
                  {t("deleteAccount.cancel", "Keep my account")}
                </button>
              </div>
            </form>
          )}

          {!status?.can_delete && (
            <>
              {err && !status && <div className="da-box err" role="alert">⚠ {err}</div>}
              <div className="da-actions">
                {!loading && !status && (
                  <button type="button" className="da-btn outline" onClick={() => { setErr(""); setReload((n) => n + 1); }}>
                    {t("deleteAccount.retry", "Try again")}
                  </button>
                )}
                <button type="button" className="da-btn plain" onClick={reset}>{t("deleteAccount.close", "Cancel")}</button>
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}
