import { describe, expect, it, vi } from "vitest";
import {
  attemptQueuedTap,
  buildServerErrorOutcome,
  classifyReplay,
  formatServerTapError,
  isTransportError,
} from "./scan-tap-outcome";

describe("isTransportError", () => {
  it("treats any error as a transport failure when the device is offline", () => {
    expect(isTransportError(new Error("Anything"), false)).toBe(true);
    expect(isTransportError(null, false)).toBe(true);
  });

  it("treats fetch TypeError and network failure messages as transport errors while online", () => {
    expect(isTransportError(new TypeError("Failed to fetch"), true)).toBe(true);
    expect(
      isTransportError(
        new TypeError("NetworkError when attempting to fetch resource."),
        true,
      ),
    ).toBe(true);
    expect(isTransportError(new Error("ERR_INTERNET_DISCONNECTED"), true)).toBe(
      true,
    );
  });

  it("does not treat thrown server-action errors or Next.js digest errors as transport errors", () => {
    expect(
      isTransportError(
        new Error("Invalid attendance write result returned by Supabase."),
        true,
      ),
    ).toBe(false);
    expect(
      isTransportError(
        new Error("Invalid open visit data returned by Supabase."),
        true,
      ),
    ).toBe(false);

    const nextProdError = Object.assign(
      new Error(
        "An error occurred in the Server Components render. The specific message is omitted in production builds to avoid leaking sensitive details.",
      ),
      { digest: "1234567890" },
    );
    expect(isTransportError(nextProdError, true)).toBe(false);

    const nextServerTypeError = Object.assign(
      new TypeError("Cannot read properties of undefined"),
      { digest: "abc123" },
    );
    expect(isTransportError(nextServerTypeError, true)).toBe(false);
  });
});

describe("buildServerErrorOutcome", () => {
  it("builds an error ScanState and LastTapResult with the server message", () => {
    const outcome = buildServerErrorOutcome(
      new Error("Invalid open visit data returned by Supabase."),
      "CARD-001",
      null,
      "2026-12-21T08:00:00.000Z",
    );

    expect(outcome.scan).toEqual({
      kind: "error",
      message: "Invalid open visit data returned by Supabase.",
    });
    expect(outcome.lastResult).toEqual({
      student: null,
      identifier: "CARD-001",
      message: "Invalid open visit data returned by Supabase.",
      tone: "error",
      at: "2026-12-21T08:00:00.000Z",
    });
  });

  it("replaces opaque Next.js production digest text with an actionable operator message", () => {
    const message = formatServerTapError(
      new Error(
        "An error occurred in the Server Components render. The specific message is omitted in production builds.",
      ),
    );
    expect(message).toBe(
      "Server error while recording scan. Please try again or contact an administrator.",
    );
  });
});

describe("attemptQueuedTap", () => {
  it("returns unreachable when replay hits a transport error", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const attempt = await attemptQueuedTap(
      { id: "tap-1" },
      async () => {
        throw new TypeError("Failed to fetch");
      },
      true,
    );

    expect(attempt).toEqual({ kind: "unreachable" });
    expect(consoleSpy).toHaveBeenCalledOnce();
    consoleSpy.mockRestore();
  });

  it("returns server_error when replay throws a server-side exception so the tap is not retried forever", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const attempt = await attemptQueuedTap(
      { id: "tap-poison" },
      async () => {
        throw new Error("Invalid attendee data returned by Supabase.");
      },
      true,
    );

    expect(attempt).toEqual({
      kind: "server_error",
      reason: "Invalid attendee data returned by Supabase.",
    });
    expect(consoleSpy).toHaveBeenCalledOnce();
    consoleSpy.mockRestore();
  });

  it("returns result when replay resolves normally", async () => {
    const expected = { success: true, message: "Welcome!" };
    const attempt = await attemptQueuedTap(
      { id: "tap-ok" },
      async () => expected,
      true,
    );

    expect(attempt).toEqual({ kind: "result", result: expected });
  });

  it("treats any replay error as unreachable when the device is offline", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const attempt = await attemptQueuedTap(
      { id: "tap-offline" },
      async () => {
        throw new Error("Offline rejection");
      },
      false,
    );

    expect(attempt).toEqual({ kind: "unreachable" });
    expect(consoleSpy).toHaveBeenCalledOnce();
    consoleSpy.mockRestore();
  });
});

describe("classifyReplay", () => {
  it("separates synced, permanently rejected, and retryable outcomes", () => {
    expect(classifyReplay({ success: true, message: "Checked in." })).toBe(
      "synced",
    );
    expect(
      classifyReplay({
        success: false,
        message: "Already checked in.",
        alreadyInside: true,
      }),
    ).toBe("rejected");
    expect(
      classifyReplay({
        success: false,
        message: "No active check-in.",
        noActiveVisit: true,
      }),
    ).toBe("rejected");
    expect(
      classifyReplay({
        success: false,
        message: "Could not record check-in.",
      }),
    ).toBe("retry");
  });
});
