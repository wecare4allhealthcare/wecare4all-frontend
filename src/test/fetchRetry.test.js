import { describe, it, expect, vi, afterEach } from "vitest";
import { fetchWithRetry, isTransientStatus } from "../utils/fetchRetry";

describe("fetchWithRetry", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("retries GET twice on 502 then succeeds", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ status: 502 })
      .mockResolvedValueOnce({ status: 503 })
      .mockResolvedValueOnce({ status: 200, ok: true });
    vi.stubGlobal("fetch", fetchMock);

    const res = await fetchWithRetry("/api/v1/doctors", {}, { retries: 2, backoffMs: 1 });
    expect(res.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("does not retry POST", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ status: 502 });
    vi.stubGlobal("fetch", fetchMock);

    const res = await fetchWithRetry("/api/v1/appointments/book", { method: "POST" }, { retries: 2, backoffMs: 1 });
    expect(res.status).toBe(502);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("retries network failures on GET", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce({ status: 200, ok: true });
    vi.stubGlobal("fetch", fetchMock);

    const res = await fetchWithRetry("/api/v1/blog/posts", {}, { retries: 2, backoffMs: 1 });
    expect(res.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("treats 502/503/504 as transient", () => {
    expect(isTransientStatus(502)).toBe(true);
    expect(isTransientStatus(404)).toBe(false);
  });
});
