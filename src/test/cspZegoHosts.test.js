import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

function read(rel) {
  return readFileSync(resolve(root, rel), "utf8");
}

describe("ZEGOCLOUD CSP connect-src hosts", () => {
  const required = [
    "wss://*.coolzcloud.com",
    "wss://coolzcloud.com",
    "wss://*.zegocloud.com",
    "https://*.coolzcloud.com",
    "https://*.zegocloud.com",
    "wss://zegocloud.com",
    "https://coolzcloud.com",
    "https://zegocloud.com",
  ];

  it.each(["index.html", "render.yaml", "vercel.json"])("%s lists apex and wildcard Zego hosts", (file) => {
    const text = read(file);
    for (const host of required) {
      expect(text).toContain(host);
    }
  });
});
