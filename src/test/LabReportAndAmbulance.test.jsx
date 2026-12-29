import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key, fallback, vars = {}) => fallback.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k]),
    i18n: { language: "en" },
  }),
}));

import LabReportButton from "../components/LabReportButton";
import LabReportUpload from "../components/LabReportUpload";
import CallFloatButton from "../components/CallFloatButton";
import { CookieConsentBanner } from "../components/CookieConsentBanner";

const SIGNED = "https://storage.test/report.pdf?token=abc";
const respond = (body, ok = true) => vi.stubGlobal("fetch", vi.fn(async () => ({ ok, json: async () => body })));
const fakeTab = () => ({ opener: window, closed: false, location: { replace: vi.fn() }, close: vi.fn() });

beforeEach(() => localStorage.setItem("wc4a_token", "tok"));
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("LabReportButton", () => {
  it("opens the tab during the click, then loads the signed URL", async () => {
    const tab = fakeTab();
    const open = vi.spyOn(window, "open").mockReturnValue(tab);
    respond({ url: SIGNED, expires_in: 300 });
    render(<LabReportButton bookingId="b1" hasReport />);

    fireEvent.click(screen.getByRole("button", { name: "View report" }));
    expect(open).toHaveBeenCalledTimes(1);
    expect(tab.opener).toBeNull();

    await waitFor(() => expect(tab.location.replace).toHaveBeenCalledWith(SIGNED));
    const [url, opts] = fetch.mock.calls[0];
    expect(url).toMatch(/\/lab-bookings\/b1\/report$/);
    expect(opts.headers.Authorization).toBe("Bearer tok");
  });

  it("shows a plain link when the popup is blocked", async () => {
    vi.spyOn(window, "open").mockReturnValue(null);
    respond({ url: SIGNED, expires_in: 300 });
    render(<LabReportButton bookingId="b1" hasReport />);
    fireEvent.click(screen.getByRole("button"));
    expect(await screen.findByRole("link", { name: "Open report now" })).toHaveAttribute("href", SIGNED);
  });

  it("closes the tab and reports errors", async () => {
    const tab = fakeTab();
    vi.spyOn(window, "open").mockReturnValue(tab);
    respond({ detail: "No access" }, false);
    render(<LabReportButton bookingId="b1" hasReport />);
    fireEvent.click(screen.getByRole("button"));
    expect(await screen.findByRole("alert")).toHaveTextContent("No access");
    expect(tab.close).toHaveBeenCalled();
  });

  it("keeps legacy links and ignores unsafe ones", () => {
    const { container, rerender } = render(<LabReportButton bookingId="b1" legacyUrl="https://lab.test/r.pdf" />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "https://lab.test/r.pdf");
    rerender(<LabReportButton bookingId="b1" legacyUrl="javascript:alert(1)" />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("LabReportUpload", () => {
  it("uploads the chosen file and then calls onUploaded", async () => {
    respond({ status: "success", has_report: true });
    const onUploaded = vi.fn();
    render(<LabReportUpload booking={{ id: "b1" }} marksReady onUploaded={onUploaded} />);
    const file = new File(["%PDF-1.7"], "r.pdf", { type: "application/pdf" });
    fireEvent.change(screen.getByLabelText(/Upload report file/), { target: { files: [file] } });
    fireEvent.click(screen.getByRole("button", { name: "Upload & Mark Report Ready" }));

    await waitFor(() => expect(onUploaded).toHaveBeenCalled());
    const [, opts] = fetch.mock.calls[0];
    expect(opts.method).toBe("POST");
    expect(opts.body.get("file").name).toBe("r.pdf");
  });

  it("rejects unsupported files without uploading", () => {
    respond({});
    render(<LabReportUpload booking={{ id: "b1" }} />);
    const file = new File(["hi"], "r.txt", { type: "text/plain" });
    fireEvent.change(screen.getByLabelText(/Upload report file/), { target: { files: [file] } });
    expect(screen.getByRole("alert")).toHaveTextContent("Only PDF, JPG, or PNG");
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("CallFloatButton", () => {
  it("offers an ambulance call next to Call us", () => {
    render(<CallFloatButton />);
    expect(screen.getByRole("link", { name: /Call us/ })).toBeInTheDocument();
    const ambulance = screen.getByRole("link", { name: "Call emergency ambulance 108" });
    expect(ambulance).toHaveAttribute("href", "tel:108");
    expect(ambulance).toHaveTextContent("108");
    expect(ambulance).not.toHaveTextContent("Ambulance");
  });

  it("gets the cookie banner height only while the banner is open", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ height: 120 });
    render(<CookieConsentBanner />);
    const root = document.documentElement.style;
    expect(root.getPropertyValue("--wc-cookie-offset")).toBe("120px");
    fireEvent.click(screen.getByRole("button", { name: "Decline" }));
    expect(root.getPropertyValue("--wc-cookie-offset")).toBe("");
  });
});
