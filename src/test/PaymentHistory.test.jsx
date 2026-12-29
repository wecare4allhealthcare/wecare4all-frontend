import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import PaymentHistory from "../pages/patient/PaymentHistory";
import { canJoinVideo } from "../utils/physiotherapy";

const items = [
  { id: "appointment:a1", category: "appointment", source_id: "a1", title: "Visit", amount: 500, currency: "INR",
    status: "pending", can_pay: true, pay_mode: "link", link: "/patient/payment/a1" },
  { id: "lab:l1", category: "lab", source_id: "l1", title: "CBC", amount: 700, currency: "INR",
    status: "pending", can_pay: true, pay_mode: "inline", link: "/patient/lab-tests" },
  { id: "plan:s1", category: "plan", source_id: "s1", title: "Gold", amount: 1000, currency: "INR",
    status: "paid", can_pay: false },
];

function mockApi(manual) {
  let paid = false;
  const calls = [];
  globalThis.fetch = vi.fn(async (url) => {
    const path = String(url).replace(/^.*\/api\/v1/, "");
    calls.push(path);
    let body = {};
    if (path === "/payment-history") {
      body = { payments: items.map((i) => (paid && i.source_id === "l1" ? { ...i, status: "paid", can_pay: false } : i)),
        unavailable_categories: ["pharmacy"] };
    } else if (path === "/payment-settings") body = { manual_upi_enabled: manual, upi_id: "x@upi" };
    else if (path.endsWith("/create-order")) body = { order_id: "order_1", amount: 70000, key_id: "k" };
    else if (path.endsWith("/verify")) paid = true;
    return { ok: true, status: 200, json: async () => body };
  });
  return calls;
}

afterEach(() => { cleanup(); delete window.Razorpay; });

describe("PaymentHistory", () => {
  it("filters and pays a lab booking in place", async () => {
    const calls = mockApi(false);
    window.Razorpay = function (opts) {
      this.on = () => {};
      this.open = () => opts.handler({ razorpay_order_id: "order_1", razorpay_payment_id: "p", razorpay_signature: "s" });
    };
    render(<MemoryRouter><PaymentHistory /></MemoryRouter>);
    expect(await screen.findByText("Visit")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Pharmacy");
    await userEvent.click(screen.getByRole("button", { name: "Lab Tests (1)" }));
    expect(screen.queryByText("Visit")).toBeNull();
    await userEvent.click(screen.getByRole("button", { expanded: false }));
    await userEvent.click(await screen.findByRole("button", { name: /with Razorpay/ }));
    expect(await screen.findByRole("status")).toHaveTextContent("Payment received");
    expect(calls).toContain("/lab-bookings/l1/create-order");
    expect(calls).toContain("/lab-bookings/verify");
  });

  it("uses manual UPI when enabled", async () => {
    mockApi(true);
    render(<MemoryRouter><PaymentHistory /></MemoryRouter>);
    await screen.findByText("CBC");
    await userEvent.click(screen.getByRole("button", { expanded: false }));
    expect(await screen.findByRole("textbox")).toBeInTheDocument();
  });
});

it("lets free approved online physio sessions join", () => {
  const b = { session_type: "online", status: "approved", payment_status: "pending", payment_amount: 0 };
  expect(canJoinVideo(b)).toBe(true);
  expect(canJoinVideo({ ...b, payment_amount: 400 })).toBe(false);
  expect(canJoinVideo({ ...b, payment_amount: null })).toBe(false);
  expect(canJoinVideo({ ...b, status: "pending" })).toBe(false);
});
