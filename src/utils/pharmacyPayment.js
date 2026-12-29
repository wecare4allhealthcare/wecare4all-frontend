// Mirrors the payment rules in app/routes/pharmacy.py.
const LOCKED = ["paid", "pending_verification", "refund_pending", "refunded"];

export function isPriceLocked(order) {
  return LOCKED.includes(order?.payment_status);
}

export function pharmacyPaymentInfo(order, t) {
  switch (order?.payment_status) {
    case "paid": {
      const online = Boolean(order.gateway_payment_id || order.payment_reference);
      return {
        label: online ? t("pharmacyPayment.paidOnline", "Paid online") : t("pharmacyPayment.paid", "Paid"),
        bg: "#dcfce7", color: "#15803d",
        note: online
          ? t("pharmacyPayment.lockedOnline", "Paid online. The amount and payment status are locked.")
          : t("pharmacyPayment.lockedPaid", "This order is paid, so the amount is locked."),
      };
    }
    case "pending_verification":
      return {
        label: t("pharmacyPayment.verifying", "Verifying payment"), bg: "#eff6ff", color: "#1d4ed8",
        note: t("pharmacyPayment.lockedVerifying", "A UPI payment is being verified, so the amount is locked."),
      };
    case "refund_pending":
    case "refunded":
      return {
        label: order.payment_status === "refunded" ? t("pharmacyPayment.refunded", "Refunded") : t("pharmacyPayment.refundPending", "Refund pending"),
        bg: "#f5f3ff", color: "#6d28d9",
        note: t("pharmacyPayment.lockedRefund", "The amount is locked for refunded orders."),
      };
    default:
      return { label: t("pharmacyPayment.unpaid", "Unpaid"), bg: "#fffbeb", color: "#b45309", note: "" };
  }
}
