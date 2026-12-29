/**
 * Shared Razorpay Checkout loader + opener.
 * checkout.js is served from checkout.razorpay.com (Razorpay's CDN).
 * The key secret never belongs here — only the public key_id from our API.
 */

export function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(!!window.Razorpay));
      existing.addEventListener("error", () => resolve(false));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    // Drop a failed tag so the next attempt loads it again.
    script.onload = () => { if (!window.Razorpay) script.remove(); resolve(!!window.Razorpay); };
    script.onerror = () => { script.remove(); resolve(false); };
    document.body.appendChild(script);
  });
}

export function razorpayFailureMessage(response) {
  const err = response?.error || {};
  return err.description || err.reason || "Payment failed. Please try again.";
}

/**
 * Opens Razorpay Checkout. `onDismiss` runs when the user closes the
 * modal; `onFailed` runs on payment.failed. Neither marks anything paid.
 */
export function openRazorpayCheckout({
  order,
  description,
  prefill,
  onSuccess,
  onDismiss,
  onFailed,
}) {
  const rz = new window.Razorpay({
    key: order.key_id,
    amount: order.amount,
    currency: order.currency || "INR",
    name: "We Care 4 'all'",
    description: description || "Payment",
    order_id: order.order_id,
    prefill: prefill || {},
    theme: { color: "#5B9E32" },
    handler: onSuccess,
    modal: {
      ondismiss: () => {
        if (typeof onDismiss === "function") onDismiss();
      },
    },
  });
  rz.on("payment.failed", (response) => {
    if (typeof onFailed === "function") onFailed(response);
  });
  rz.open();
  return rz;
}
