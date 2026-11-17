import { describe, expect, it } from "vitest";
import { academicYearAliases } from "@/utils/formatters";
import type { OrganizationMemberRow, Student } from "../types";
import {
  hasPioneerSeat,
  hasTechForgeSeat,
  resolvePioneerSeat,
  resolveTechForgeSeat,
} from "./seats";

/** Attaches a membership to the given desk without repeating the embed shape. */
function membership(
  desk: "pioneers" | "tech-forge",
  overrides: Partial<OrganizationMemberRow> = {},
): OrganizationMemberRow {
  const organizationId = desk === "pioneers" ? 1 : 2;
  return {
    id: `member-${desk}-${overrides.academic_year ?? "stay"}`,
    student_id: "student-1",
    organization_id: organizationId,
    role_id: 1,
    academic_year: null,
    is_active: true,
    organization_roles: {
      id: 1,
      organization_id: organizationId,
      name: desk === "pioneers" ? "Governor" : "Lead",
      organizations: { id: organizationId, slug: desk, name: desk },
    },
    ...overrides,
  };
}

function student(...members: OrganizationMemberRow[]): Student {
  return {
    id: "student-1",
    first_name: "Revert",
    last_name: "Tejada",
    organization_members: members,
  };
}

const [currentYear] = academicYearAliases();

describe("resolvePioneerSeat", () => {
  it("returns null when the student holds no memberships", () => {
    expect(resolvePioneerSeat(student())).toBeNull();
    expect(resolvePioneerSeat({ ...student(), organization_members: null })).toBeNull();
  });

  it("prefers the current term over an older one", () => {
    const seat = resolvePioneerSeat(
      student(
        membership("pioneers", { academic_year: "2024–25", role_id: 8 }),
        membership("pioneers", { academic_year: currentYear, role_id: 3 }),
      ),
    );

    expect(seat?.academicYear).toBe(currentYear);
    expect(seat?.position).toBe("Governor");
  });

  it("falls back to the most recent past term when no seat is current", () => {
    const seat = resolvePioneerSeat(
      student(
        membership("pioneers", { academic_year: "2023–24" }),
        membership("pioneers", { academic_year: "2024–25" }),
      ),
    );

    expect(seat?.academicYear).toBe("2024–25");
  });

  it("ignores inactive memberships and other desks", () => {
    expect(
      resolvePioneerSeat(
        student(
          membership("pioneers", { academic_year: currentYear, is_active: false }),
          membership("tech-forge"),
        ),
      ),
    ).toBeNull();
  });

  it("prints the join year as the member-since label", () => {
    const seat = resolvePioneerSeat(
      student(
        membership("pioneers", {
          academic_year: currentYear,
          joined_at: "2025-08-14T00:00:00.000Z",
        }),
      ),
    );

    expect(seat?.since).toBe("2025");
  });
});

describe("resolveTechForgeSeat", () => {
  it("returns the single whole-stay membership", () => {
    const seat = resolveTechForgeSeat(student(membership("tech-forge")));
    expect(seat?.position).toBe("Lead");
    expect(seat?.academicYear).toBeNull();
  });

  it("returns null for a Pioneer-only student", () => {
    expect(resolveTechForgeSeat(student(membership("pioneers")))).toBeNull();
  });
});

describe("seat membership checks", () => {
  it("counts only a current-term Pioneer seat as membership", () => {
    expect(
      hasPioneerSeat(student(membership("pioneers", { academic_year: currentYear }))),
    ).toBe(true);
    expect(
      hasPioneerSeat(student(membership("pioneers", { academic_year: "2024–25" }))),
    ).toBe(false);
  });

  it("matches every stored spelling of the current academic year", () => {
    const [, hyphenated, , longForm] = academicYearAliases();
    for (const label of [currentYear, hyphenated, longForm]) {
      expect(hasPioneerSeat(student(membership("pioneers", { academic_year: label })))).toBe(
        true,
      );
    }
  });

  it("treats any Tech Forge row as membership", () => {
    expect(hasTechForgeSeat(student(membership("tech-forge")))).toBe(true);
    expect(hasTechForgeSeat(student())).toBe(false);
  });

  it("allows both desks at once", () => {
    const both = student(
      membership("pioneers", { academic_year: currentYear }),
      membership("tech-forge"),
    );
    expect(hasPioneerSeat(both)).toBe(true);
    expect(hasTechForgeSeat(both)).toBe(true);
  });
});
