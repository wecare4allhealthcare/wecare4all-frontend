import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import "../i18n";
import { AuthContext } from "../context/AuthContext";
import PatientProfile from "../pages/patient/Profile";
import SetPasswordPopup, { consumePendingPasswordSetup } from "../pages/patient/SetPasswordPopup";
import ChangePassword from "../pages/company/ChangePassword";

vi.mock("../components/SEO", () => ({ default: () => null }));

function mockApi(routes) {
  const calls = [];
  vi.stubGlobal("fetch", vi.fn(async (url, opts = {}) => {
    const key = Object.keys(routes).find((k) => url.endsWith(k));
    calls.push({ url, body: opts.body ? JSON.parse(opts.body) : null, auth: opts.headers?.Authorization });
    return { ok: !!key, status: key ? 200 : 404, json: async () => routes[key] || {} };
  }));
  return calls;
}

function renderWithAuth(ui, logout = vi.fn()) {
  render(
    <AuthContext.Provider value={{ user: { name: "Pat", role: "patient" }, role: "patient", logout }}>
      <MemoryRouter initialEntries={["/start"]}>
        <Routes>
          <Route path="/start" element={ui} />
          <Route path="/" element={<p>home page</p>} />
          <Route path="/patient/dashboard" element={<p>dashboard</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
  return logout;
}

const type = (el, value) => fireEvent.change(el, { target: { value } });

afterEach(() => { vi.unstubAllGlobals(); sessionStorage.clear(); localStorage.clear(); });

describe("password change and account deletion", () => {
  it("hides the current password for a first password, then requires it", async () => {
    const calls = mockApi({
      "/auth/me": { name: "Pat", has_password: false },
      "/company/employee/change-password": { status: "success" },
    });
    renderWithAuth(<PatientProfile />);
    await screen.findByText("Set Password");
    expect(screen.queryByLabelText("Current Password")).toBeNull();
    type(screen.getByLabelText("New Password"), "long-enough-1");
    type(screen.getByLabelText("Confirm New Password"), "long-enough-1");
    fireEvent.click(screen.getByText("Update Password"));
    await screen.findByLabelText("Current Password");
    expect(calls.find((c) => c.body).body).toEqual({ new_password: "long-enough-1" });
  });

  it("deletes the account with password and typed confirmation", async () => {
    const calls = mockApi({
      "/auth/me": { name: "Pat", has_password: true },
      "/account/deletion-status": { can_delete: true, blockers: [], reauth_method: "password", confirmation_phrase: "DELETE" },
      "/account/delete": { status: "success" },
    });
    const logout = renderWithAuth(<PatientProfile />);
    const start = await screen.findByText("Delete my account");
    expect(start.closest("form")).toBeNull();
    fireEvent.click(start);
    const btn = await screen.findByText("Permanently delete account");
    type(document.getElementById("da-password"), "secret-pass");
    expect(btn.disabled).toBe(true);
    type(document.getElementById("da-confirm"), "DELETE");
    fireEvent.click(btn);
    await screen.findByText("home page");
    expect(logout).toHaveBeenCalled();
    expect(calls.at(-1).body).toEqual({ confirmation: "DELETE", current_password: "secret-pass" });
  });

  it("shows blockers", async () => {
    mockApi({
      "/auth/me": { name: "Pat", has_password: true },
      "/account/deletion-status": { can_delete: false, blockers: [{ code: "x", message: "Refund pending" }] },
    });
    renderWithAuth(<PatientProfile />);
    fireEvent.click(await screen.findByText("Delete my account"));
    await screen.findByText("Refund pending");
    expect(screen.queryByText("Permanently delete account")).toBeNull();
  });

  it("asks for the temporary password on the forced change page", async () => {
    const calls = mockApi({
      "/company/password-status": { has_password: true, must_change_password: true },
      "/company/employee/change-password": { status: "success" },
    });
    renderWithAuth(<ChangePassword />);
    type(screen.getByLabelText("Temporary Password"), "temp-pass");
    const inputs = document.querySelectorAll("input");
    type(inputs[1], "long-enough-1");
    type(inputs[2], "long-enough-1");
    fireEvent.submit(inputs[0].closest("form"));
    await waitFor(() => expect(calls.find((c) => c.body)?.body)
      .toEqual({ current_password: "temp-pass", new_password: "long-enough-1" }));
  });

  it("offers OTP recovery in the setup popup only when chosen", async () => {
    const calls = mockApi({
      "/company/password-status": { has_password: true, must_change_password: true },
      "/auth/reset-password": { status: "success" },
    });
    sessionStorage.setItem("wc4a_show_password_setup", JSON.stringify({ hasPassword: true, resetToken: "rt" }));
    consumePendingPasswordSetup();
    const onDone = vi.fn();
    render(<SetPasswordPopup patientId="WC-1" onDone={onDone} />);
    expect(screen.getByLabelText("Temporary password")).toBeTruthy();
    fireEvent.click(screen.getByText(/Don't have it/));
    type(screen.getByLabelText("Set a password"), "long-enough-1");
    type(screen.getByLabelText("Confirm password"), "long-enough-1");
    fireEvent.click(screen.getByText("Set Password"));
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(calls.find((c) => c.body).auth).toBe("Bearer rt");
  });
});
