import { describe, expect, it } from "vitest";
import { generateToken, hashToken } from "@/server/auth/tokens";

describe("tokens", () => {
  it("generates a 64-character hex token by default", () => {
    expect(generateToken()).toMatch(/^[a-f0-9]{64}$/);
  });

  it("hashes deterministically without exposing the token", () => {
    const token = "my-secret-token";
    const hash = hashToken(token);
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(hash).not.toContain(token);
    expect(hashToken(token)).toBe(hash);
  });
});
