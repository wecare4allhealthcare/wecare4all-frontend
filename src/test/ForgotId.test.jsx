import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ForgotId from "../components/ForgotId";
import { authAPI } from "../services/api";

vi.mock("../services/api", () => ({
  authAPI: { forgotId: vi.fn() },
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("ForgotId", () => {
  it("asks for the registered email and confirms the ID was sent", async () => {
    authAPI.forgotId.mockResolvedValue({ data: { message: "ok" } });
    const user = userEvent.setup();
    render(<ForgotId onBack={() => {}} />);

    await user.type(screen.getByLabelText("Email Address"), "asha@example.com");
    await user.click(screen.getByRole("button", { name: "Send Patient ID" }));

    expect(authAPI.forgotId).toHaveBeenCalledWith("asha@example.com");
    expect(screen.getByText(/we've sent the Patient ID to that email/i)).toBeInTheDocument();
  });
});
