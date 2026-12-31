import { describe, it, expect, vi, afterEach } from "vitest";
import { ensureCallMediaPermissions } from "../utils/callMedia";

describe("ensureCallMediaPermissions", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("stops the preview tracks after permission is granted", async () => {
    const stop = vi.fn();
    const getUserMedia = vi.fn().mockResolvedValue({
      getTracks: () => [{ stop }, { stop }],
    });
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });

    await expect(ensureCallMediaPermissions()).resolves.toBe(true);
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(stop).toHaveBeenCalledTimes(2);
  });

  it("returns false when the browser denies camera access", async () => {
    vi.stubGlobal("navigator", {
      mediaDevices: { getUserMedia: vi.fn().mockRejectedValue(new Error("denied")) },
    });
    await expect(ensureCallMediaPermissions()).resolves.toBe(false);
  });
});
