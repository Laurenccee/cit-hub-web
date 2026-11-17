import { describe, expect, it } from "vitest";
import { SEAT_DESKS } from "../../constants/seats";
import {
  canAppointSeat,
  seatDeskCopy,
  seatDialogDescription,
} from "./desk-copy";

describe("seatDeskCopy", () => {
  it("scopes Pioneer seats to a term and Tech Forge to the whole stay", () => {
    expect(seatDeskCopy(SEAT_DESKS.PIONEER)).toEqual({
      label: "Pioneer",
      termScoped: true,
    });
    expect(seatDeskCopy(SEAT_DESKS.TECH_FORGE)).toEqual({
      label: "Tech Forge",
      termScoped: false,
    });
  });
});

describe("seatDialogDescription", () => {
  it("tells Pioneers that earlier terms stay on file", () => {
    expect(
      seatDialogDescription(SEAT_DESKS.PIONEER, true, "Revert Tejada"),
    ).toContain("Earlier terms stay on file");
  });

  it("points a new Pioneer at the public register", () => {
    expect(
      seatDialogDescription(SEAT_DESKS.PIONEER, false, "Revert Tejada"),
    ).toContain("published on the Pioneers register");
  });

  it("says a revoked Tech Forge member returns to a student account", () => {
    expect(
      seatDialogDescription(SEAT_DESKS.TECH_FORGE, true, "Revert Tejada"),
    ).toContain("return them to a student account");
  });

  it("says Tech Forge membership lasts the whole college stay", () => {
    expect(
      seatDialogDescription(SEAT_DESKS.TECH_FORGE, false, "Revert Tejada"),
    ).toContain("lasts the whole college stay");
  });

  it("addresses the student by name in every case", () => {
    for (const desk of Object.values(SEAT_DESKS)) {
      for (const isMember of [true, false]) {
        expect(seatDialogDescription(desk, isMember, "Revert Tejada")).toContain(
          "Revert Tejada",
        );
      }
    }
  });
});

describe("canAppointSeat", () => {
  it("never allows an appoint without a seat", () => {
    expect(canAppointSeat(SEAT_DESKS.PIONEER, "", "2026–27")).toBe(false);
    expect(canAppointSeat(SEAT_DESKS.TECH_FORGE, "", "")).toBe(false);
  });

  it("requires the year for a Pioneer seat", () => {
    expect(canAppointSeat(SEAT_DESKS.PIONEER, "Governor", "")).toBe(false);
    expect(canAppointSeat(SEAT_DESKS.PIONEER, "Governor", "2026–27")).toBe(true);
  });

  it("takes a Tech Forge seat without a year", () => {
    expect(canAppointSeat(SEAT_DESKS.TECH_FORGE, "Lead", "")).toBe(true);
  });
});
