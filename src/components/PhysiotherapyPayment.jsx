import { useEffect, useState } from "react";
import ManualUpiPayment from "./ManualUpiPayment";
import { loadRazorpayScript, openRazorpayCheckout, razorpayFailureMessage } from "../utils/razorpayCheckout";
import { physioRequest, rupees } from "../utils/physiotherapy";

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

// Follows the platform payment setting: Manual UPI while admin has it on,
// otherwise Razorpay.
export default function PhysiotherapyPayment({ booking, onDone }) {
  const [settings, setSettings] = useState(null);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${API}/payment-settings`)
      .then((r) => r.json())
      .then(setSettings)
      .catch(() => setSettings({ manual_upi_enabled: false }));
  }, []);

  const payRazorpay = async () => {
    if (paying) return;
    setPaying(true);
    setError("");
    try {
      if (!(await loadRazorpayScript())) throw new Error("Couldn't load the payment gateway. Check your internet.");
      const order = await physioRequest(`/${booking.id}/create-order`, { method: "POST" });
      openRazorpayCheckout({
        order,
        description: "Physiotherapy Session",
        onSuccess: async (response) => {
          try {
            await physioRequest(`/${booking.id}/verify`, {
              method: "POST",
              body: {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              },
            });
            setPaying(false);
            onDone?.("paid");
          } catch {
            // Keep Pay disabled: the money was captured.
            setError("Payment received but verification failed. Please contact support.");
          }
        },
        onDismiss: () => setPaying(false),
        onFailed: (response) => {
          setPaying(false);
          setError(razorpayFailureMessage(response));
        },
      });
    } catch (err) {
      setError(err.message);
      setPaying(false);
    }
  };

  if (!settings) return <p style={{ fontSize: 13, color: "var(--wc-muted)" }}>Loading payment options…</p>;

  if (settings.manual_upi_enabled) {
    return (
      <ManualUpiPayment
        submitEndpoint={`/physiotherapy/${booking.id}/submit-utr`}
        token={localStorage.getItem("wc4a_token")}
        amount={booking.payment_amount}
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
        {paying ? "Processing…" : `Pay ${rupees(booking.payment_amount)} with Razorpay`}
      </button>
      {error && <p role="alert" style={{ color: "#dc2626", fontSize: 13, marginTop: 8 }}>⚠ {error}</p>}
    </div>
  );
}
