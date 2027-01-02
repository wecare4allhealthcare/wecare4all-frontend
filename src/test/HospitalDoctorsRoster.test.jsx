import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import HospitalDoctorsRoster from "../components/HospitalDoctorsRoster";
import { hospitalDoctorDrafts, normalizeHospitalDoctors } from "../utils/hospitalDoctors";

afterEach(() => cleanup());

function RosterHarness({ initial = [] }) {
  const [doctors, setDoctors] = useState(initial);
  return <HospitalDoctorsRoster value={doctors} onChange={setDoctors} />;
}

describe("hospitalDoctorDrafts", () => {
  it("keeps a newly added blank doctor row", () => {
    expect(hospitalDoctorDrafts([{ name: "", qualification: "", specialization: "" }])).toHaveLength(1);
    expect(normalizeHospitalDoctors([{ name: "", qualification: "", specialization: "" }])).toHaveLength(0);
  });
});

describe("HospitalDoctorsRoster", () => {
  it("shows a blank doctor row after + Add Doctor is clicked", async () => {
    const user = userEvent.setup();
    render(<RosterHarness />);

    await user.click(screen.getByRole("button", { name: "+ Add Doctor" }));

    expect(screen.getByPlaceholderText("Name")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Qualification")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove doctor" })).toBeInTheDocument();
  });

  it("lets the user type a doctor name into the new row", async () => {
    const user = userEvent.setup();
    render(<RosterHarness />);

    await user.click(screen.getByRole("button", { name: "+ Add Doctor" }));
    await user.type(screen.getByPlaceholderText("Name"), "Dr Meena");

    expect(screen.getByPlaceholderText("Name")).toHaveValue("Dr Meena");
  });
});
