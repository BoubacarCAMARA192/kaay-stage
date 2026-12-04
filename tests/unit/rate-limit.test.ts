import { afterEach, describe, expect, it, vi } from "vitest";
import { checkRateLimit, resetRateLimit } from "@/server/auth/rate-limit";

describe("checkRateLimit", () => {
  afterEach(() => {
    vi.useRealTimers();
    resetRateLimit("test-key");
  });

  it("allows requests up to the limit then blocks", () => {
    expect(checkRateLimit("test-key", 2, 60).allowed).toBe(true);
    expect(checkRateLimit("test-key", 2, 60).allowed).toBe(true);
    const blocked = checkRateLimit("test-key", 2, 60);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });

  it("resets after the window expires", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    checkRateLimit("test-key", 1, 60);
    expect(checkRateLimit("test-key", 1, 60).allowed).toBe(false);
    vi.setSystemTime(new Date("2026-01-01T00:01:01Z"));
    expect(checkRateLimit("test-key", 1, 60).allowed).toBe(true);
  });

  it("isolates keys", () => {
    checkRateLimit("test-key", 1, 60);
    expect(checkRateLimit("other-key", 1, 60).allowed).toBe(true);
    resetRateLimit("other-key");
  });
});
