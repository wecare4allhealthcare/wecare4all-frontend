import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import MedicalReportsDrawer from "../components/MedicalReportsDrawer";

function fakeToken(role) {
  const payload = btoa(JSON.stringify({ role, sub: "user-1" }));
  return `aaa.${payload}.bbb`;
}

describe("in-call clinical drawer", () => {
  beforeEach(() => {
    localStorage.setItem("wc4a_token", fakeToken("doctor"));
    vi.stubGlobal("fetch", vi.fn(async (url) => {
      const path = String(url);
      if (path.includes("/video-chat/") && path.endsWith("/files")) {
        return { ok: true, json: async () => ({ files: [] }) };
      }
      if (path.includes("/appointments/appt-1")) {
        return { ok: true, json: async () => ({ appointment: { id: "appt-1", patient_id: "pat-1" } }) };
      }
      if (path.includes("/health-profile/patient/pat-1")) {
        return { ok: true, json: async () => ({ exists: true, allergies: "penicillin", height_cm: 170 }) };
      }
      if (path.includes("/patient-documents/patient/pat-1")) {
        return { ok: true, json: async () => ({ documents: [{ id: "doc-1", file_name: "cbc.pdf", document_type: "lab_report" }] }) };
      }
      if (path.includes("/patient-documents/doc-1/download")) {
        return { ok: true, json: async () => ({ url: "https://signed.test/cbc.pdf" }) };
      }
      return { ok: false, json: async () => ({ detail: "unexpected" }) };
    }));
    vi.stubGlobal("open", vi.fn());
  });

  afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it("lets the doctor open health details and a signed document link", async () => {
    const user = userEvent.setup();
    render(<MedicalReportsDrawer appointmentId="appt-1" />);
    await user.click(screen.getByRole("button", { name: /patient records/i }));
    expect(await screen.findByText("penicillin")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Documents" }));
    await user.click(screen.getByRole("button", { name: /cbc\.pdf/i }));
    await waitFor(() => {
      expect(window.open).toHaveBeenCalledWith("https://signed.test/cbc.pdf", "_blank", "noopener,noreferrer");
    });
  });

  it("keeps the patient drawer limited to call files", async () => {
    localStorage.setItem("wc4a_token", fakeToken("patient"));
    const user = userEvent.setup();
    render(<MedicalReportsDrawer appointmentId="appt-1" />);
    await user.click(screen.getByRole("button", { name: /medical reports/i }));
    expect(screen.queryByRole("button", { name: "Health" })).not.toBeInTheDocument();
    expect(screen.getByText(/no reports shared yet/i)).toBeInTheDocument();
  });
});
