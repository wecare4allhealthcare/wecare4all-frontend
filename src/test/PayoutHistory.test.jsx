import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import PayoutHistory from "../components/PayoutHistory";

afterEach(() => cleanup());

describe("PayoutHistory", () => {
  it("shows fee, commission, net payable and payout status", () => {
    render(
      <PayoutHistory
        items={[{
          id: "p1",
          patient_name: "Asha",
          appointment_date: "2026-12-20",
          fee: 500,
          platform_commission: 100,
          net_payable: 400,
          payout_status: "pending",
        }]}
      />,
    );
    expect(screen.getByText("Asha")).toBeInTheDocument();
    expect(screen.getByText("₹500")).toBeInTheDocument();
    expect(screen.getByText("₹100")).toBeInTheDocument();
    expect(screen.getByText("₹400")).toBeInTheDocument();
    expect(screen.getByText("pending")).toBeInTheDocument();
  });
});
