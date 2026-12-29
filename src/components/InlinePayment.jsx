import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import ManualUpiPayment from "./ManualUpiPayment";
import { loadRazorpayScript, openRazorpayCheckout, razorpayFailureMessage } from "../utils/razorpayCheckout";

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

// Existing payment endpoints for services that can be paid in place.
const ENDPOINTS = {
  lab: (id) => ({ create: `/lab-bookings/${id}/create-order`, verify: "/lab-bookings/verify", utr: `/lab-bookings/${id}/submit-payment-proof` }),
  home_care: (id) => ({ create: `/home-healthcare/bookings/${id}/create-order`, verify: "/home-healthcare/bookings/verify", utr: `/home-healthcare/bookings/${id}/submit-payment-proof` }),
  plan: () => ({ create: "/patient/subscription/create-order", verify: "/patient/subscription/verify", utr: "/patient/subscription/submit-payment-proof" }),
};

async function post(path, body) {
  const res = await fetch(`${API}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("wc4a_token")}` },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(typeof json.detail === "string" ? json.detail : "");
  return json;
}

const muted = { fontFamily: "'Inter',sans-serif", fontSize: 13, color: "var(--wc-muted)", margin: 0 };

/**
 * Pays for an existing booking using the platform's payment mode:
 * Manual UPI while admin has it on, otherwise Razorpay.
 * onDone("paid" | "pending_verification")
 */
export default function InlinePayment({ category, id, amount, description, onDone }) {
  const { t } = useTranslation();
  const [settings, setSettings] = useState(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");
  const endpoints = ENDPOINTS[category]?.(id);

  useEffect(() => {
    let live = true;
    setLoadFailed(false);
    fetch(`${API}/payment-settings`)
      .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
      .then((json) => { if (live) setSettings(json); })
      .catch(() => { if (live) setLoadFailed(true); });
    return () => { live = false; };
  }, [attempt]);

  if (!endpoints) return null;

  const payRazorpay = async () => {
    if (paying) return;
    setPaying(true);
    setError("");
    try {
      if (!(await loadRazorpayScript())) {
        throw new Error(t("inlinePayment.gatewayLoadFailed", "Couldn't load the payment gateway. Check your internet."));
      }
      const order = await post(endpoints.create);
      openRazorpayCheckout({
        order,
        description,
        onSuccess: async (response) => {
          try {
            await post(endpoints.verify, {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
          } catch {
            // Money was captured, so keep Pay disabled.
            setError(t("inlinePayment.verifyFailed", "Payment received but verification failed. Please contact support."));
            return;
          }
          setPaying(false);
          onDone?.("paid");
        },
        onDismiss: () => setPaying(false),
        onFailed: (response) => setError(razorpayFailureMessage(response)),
      });
    } catch (err) {
      setError(err.message || t("inlinePayment.startFailed", "Couldn't start the payment. Please try again."));
      setPaying(false);
    }
  };

  if (loadFailed) {
    return (
      <p role="alert" style={muted}>
        {t("inlinePayment.loadFailed", "Couldn't load payment options.")}{" "}
        <button type="button" onClick={() => setAttempt((n) => n + 1)} style={{
          border: "none", background: "none", padding: 0, cursor: "pointer",
          color: "var(--wc-teal)", fontWeight: 700, fontFamily: "inherit", fontSize: 13,
        }}>{t("inlinePayment.retry", "Try again")}</button>
      </p>
    );
  }
  if (!settings) return <p style={muted}>{t("inlinePayment.loading", "Loading payment options…")}</p>;

  if (settings.manual_upi_enabled) {
    return (
      <ManualUpiPayment
        submitEndpoint={endpoints.utr}
        token={localStorage.getItem("wc4a_token")}
        amount={amount}
        onSubmitted={() => onDone?.("pending_verification")}
      />
    );
  }

  return (
    <div>
      <button type="button" onClick={payRazorpay} disabled={paying} style={{
        width: "100%", padding: 13, borderRadius: 10, border: "none",
        cursor: paying ? "not-allowed" : "pointer", opacity: paying ? 0.6 : 1,
        background: "linear-gradient(135deg,var(--wc-green),var(--wc-green-dark))", color: "#fff",
        fontFamily: "'Inter',sans-serif", fontWeight: 700, fontSize: 14,
      }}>
        {paying
          ? t("inlinePayment.processing", "Processing…")
          : `${t("inlinePayment.pay", "Pay")} ₹${Number(amount || 0).toLocaleString("en-IN")} ${t("inlinePayment.withRazorpay", "with Razorpay")}`}
      </button>
      {error && <p role="alert" style={{ color: "#dc2626", fontSize: 13, margin: "8px 0 0" }}>⚠ {error}</p>}
    </div>
  );
}
