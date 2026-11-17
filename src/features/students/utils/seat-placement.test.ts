import { describe, expect, it } from "vitest";
import { ORGANIZATION_SLUGS } from "../constants/seats";
import { planSeatCorrections } from "./seat-placement";

describe("planSeatCorrections", () => {
  it("returns nothing when the form carries no seat fields", () => {
    expect(planSeatCorrections({})).toEqual([]);
  });

  it("plans a Pioneer correction with its term", () => {
    expect(
      planSeatCorrections({
        pioneerSeatId: "seat-1",
        pioneerPosition: "Governor",
        pioneerYear: "2026–27",
      }),
    ).toEqual([
      {
        seatId: "seat-1",
        slug: ORGANIZATION_SLUGS.PIONEER,
        deskLabel: "Pioneer",
        position: "Governor",
        academicYear: "2026–27",
      },
    ]);
  });

  it("plans a Tech Forge correction without a term", () => {
    expect(
      planSeatCorrections({
        techForgeSeatId: "seat-2",
        techForgePosition: "Fabrication",
      }),
    ).toEqual([
      {
        seatId: "seat-2",
        slug: ORGANIZATION_SLUGS.TECH_FORGE,
        deskLabel: "Tech Forge",
        position: "Fabrication",
      },
    ]);
  });

  it("plans both desks when the student holds both", () => {
    const corrections = planSeatCorrections({
      pioneerSeatId: "seat-1",
      pioneerPosition: "Governor",
      pioneerYear: "2026–27",
      techForgeSeatId: "seat-2",
      techForgePosition: "Lead",
    });

    expect(corrections.map((correction) => correction.slug)).toEqual([
      ORGANIZATION_SLUGS.PIONEER,
      ORGANIZATION_SLUGS.TECH_FORGE,
    ]);
  });

  it("ignores a Pioneer row without its academic year", () => {
    expect(
      planSeatCorrections({ pioneerSeatId: "seat-1", pioneerPosition: "Governor" }),
    ).toEqual([]);
  });

  it("ignores a Pioneer row without a position", () => {
    expect(
      planSeatCorrections({ pioneerSeatId: "seat-1", pioneerYear: "2026–27" }),
    ).toEqual([]);
  });

  it("keeps the Tech Forge correction when only the Pioneer trio is half-filled", () => {
    const corrections = planSeatCorrections({
      pioneerSeatId: "seat-1",
      techForgeSeatId: "seat-2",
      techForgePosition: "Design",
    });

    expect(corrections).toHaveLength(1);
    expect(corrections[0].slug).toBe(ORGANIZATION_SLUGS.TECH_FORGE);
  });
});
