import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import "../i18n";
import api from "../services/api";
import PatientCareActions from "../components/appointmentCare/PatientCareActions";
import { FollowUpBanner } from "../components/appointmentCare/FollowUpNotice";
import SecondOpinionList from "../components/appointmentCare/SecondOpinionList";
import FollowUpButton from "../pages/doctor/dashboard/FollowUpButton";
import { istDate } from "../components/appointmentCare/careUtils";

vi.mock("../services/api", () => ({ default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }));

const appt = {
  id: "a1", doctor_id: "d1", doctors: { full_name: "Dr One" }, status: "approved", appointment_type: "inperson",
  appointment_date: istDate(3), appointment_time: "10:00:00", payment_status: "paid", reschedule_count: 0,
  created_at: "2026-01-01",
};

function Where() {
  const l = useLocation();
  return <p>{l.pathname + l.search}</p>;
}
const mount = (el) => render(
  <MemoryRouter><Routes><Route path="/" element={el} /><Route path="*" element={<Where />} /></Routes></MemoryRouter>,
);

beforeEach(() => vi.resetAllMocks());
afterEach(() => vi.restoreAllMocks());

describe("appointment care", () => {
  it("reschedules and explains reconfirmation", async () => {
    api.get.mockImplementation(async (url) => ({
      data: url.includes("preview") ? { preview: [] }
        : { reschedules_remaining: 2, slots: [{ time_24: "11:00", time_12: "11:00 AM", available: true }] },
    }));
    api.put.mockResolvedValue({ data: { was_approved: true, appointment: { appointment_date: istDate(1), appointment_time: "11:00:00" } } });
    const onChanged = vi.fn();
    mount(<PatientCareActions appt={appt} onChanged={onChanged} />);
    fireEvent.click(screen.getByText("Reschedule"));
    expect(screen.getByText("Reschedules left: 2")).toBeInTheDocument();
    fireEvent.click(await screen.findByText("11:00 AM"));
    fireEvent.click(screen.getByText("Confirm new time"));
    expect(await screen.findByText(/Dr One needs to confirm/)).toBeInTheDocument();
    expect(api.put).toHaveBeenCalledWith("/appointment-care/a1/reschedule", { appointment_date: istDate(1), appointment_time: "11:00" });
    fireEvent.click(screen.getByText("Done"));
    expect(onChanged).toHaveBeenCalled();
  });

  it("hides reschedule for video and messages the care team", async () => {
    api.post.mockResolvedValue({ data: { conversation_id: 7 } });
    mount(<PatientCareActions appt={{ ...appt, appointment_type: "video" }} />);
    expect(screen.queryByText("Reschedule")).toBeNull();
    expect(screen.queryByText(/Message Doctor/)).toBeNull();
    fireEvent.click(screen.getByText(/Message Care Team/));
    expect(screen.getByText(/Message Care Team \/ Admin/)).toBeInTheDocument();
    expect(screen.getByLabelText("Your message").value).toMatch(/a1/);
    fireEvent.change(screen.getByLabelText("Your message"), { target: { value: "Please help with appointment a1" } });
    fireEvent.click(screen.getByText("Send message"));
    expect(api.post).toHaveBeenCalledWith("/chat/patient/contact-admin", { message: "Please help with appointment a1" });
    expect(await screen.findByText("/patient/chat?open=7")).toBeInTheDocument();
  });

  it("shows follow-ups until rebooked", () => {
    const done = { ...appt, status: "completed", follow_up_date: istDate(5) };
    const { unmount } = mount(<FollowUpBanner appointments={[done]} />);
    expect(screen.getByText("Book follow-up")).toHaveAttribute("href", "/doctors/d1");
    unmount();
    mount(<FollowUpBanner appointments={[done, { ...appt, id: "a2", created_at: "2026-02-01" }]} />);
    expect(screen.queryByText("Book follow-up")).toBeNull();
  });

  it("lets a doctor set a follow-up", async () => {
    api.put.mockResolvedValue({ data: { follow_up_date: istDate(7), follow_up_note: null } });
    mount(<FollowUpButton appt={{ ...appt, status: "completed", follow_up_date: null }} />);
    fireEvent.click(screen.getByText(/Set follow-up/));
    fireEvent.click(screen.getByText("7 days"));
    fireEvent.click(screen.getByText("Save"));
    expect(await screen.findByText(/Follow-up:/)).toBeInTheDocument();
  });

  it("falls back to a link when the popup is blocked", async () => {
    api.get.mockResolvedValue({ data: { enquiries: [{ id: "e1", full_name: "Asha", files: [{ path: "x.pdf", type: "pdf" }] }] } });
    api.post.mockResolvedValue({ data: { url: "https://s.example/x", expires_in: 300 } });
    vi.spyOn(window, "open").mockReturnValue(null);
    mount(<SecondOpinionList role="doctor" />);
    fireEvent.click(await screen.findByText(/Report 1 \(PDF\)/));
    await waitFor(() => expect(screen.getByText("Open the report")).toHaveAttribute("href", "https://s.example/x"));
  });
});
