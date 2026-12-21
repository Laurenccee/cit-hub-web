import { describe, expect, it } from "vitest";
import { getEventDateBounds } from "./date-range";

describe("getEventDateBounds", () => {
  it("uses the campus week boundaries regardless of server timezone", () => {
    expect(
      getEventDateBounds("week", new Date("2026-12-10T18:00:00.000Z")),
    ).toEqual({
      from: "2026-12-06T16:00:00.000Z",
      until: "2026-12-13T16:00:00.000Z",
    });
  });

  it("uses a half-open campus month interval", () => {
    expect(
      getEventDateBounds("month", new Date("2026-12-11T03:00:00.000Z")),
    ).toEqual({
      from: "2026-11-30T16:00:00.000Z",
      until: "2026-12-31T16:00:00.000Z",
    });
  });
});
