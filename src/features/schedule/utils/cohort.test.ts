import { describe, expect, it } from "vitest";
import {
  countStudentsBySection,
  findSectionForStudent,
  matchesCohort,
  type CohortIdentity,
  type CohortTarget,
} from "./cohort";

interface TestSection extends CohortTarget {
  id: string;
}

const makeSection = (
  id: string,
  overrides: Partial<TestSection> = {},
): TestSection => ({
  id,
  course_id: "course-1",
  major_id: null,
  year_level: "1st Year",
  section: "A",
  ...overrides,
});

describe("matchesCohort", () => {
  it("matches an exact cohort across course, major, year level, and section", () => {
    const cohort: CohortIdentity = {
      course_id: "course-1",
      major_id: "major-a",
      year_level: "2nd Year",
      section: "B",
    };

    expect(
      matchesCohort(
        cohort,
        makeSection("sec-1", {
          major_id: "major-a",
          year_level: "2nd Year",
          section: "B",
        }),
      ),
    ).toBe(true);

    expect(
      matchesCohort(
        cohort,
        makeSection("sec-other-major", {
          major_id: "major-b",
          year_level: "2nd Year",
          section: "B",
        }),
      ),
    ).toBe(false);
  });

  it("treats empty string and undefined IDs identically to null", () => {
    expect(
      matchesCohort(
        { course_id: "", major_id: "", year_level: "1st Year", section: "A" },
        makeSection("sec-null", { course_id: null, major_id: null }),
      ),
    ).toBe(true);
  });

  it("requires year_level and section to match anything", () => {
    expect(
      matchesCohort(
        { course_id: "course-1", major_id: null, year_level: null, section: "A" },
        makeSection("sec-1"),
      ),
    ).toBe(false);
    expect(
      matchesCohort(
        { course_id: "course-1", major_id: null, year_level: "1st Year", section: "" },
        makeSection("sec-1"),
      ),
    ).toBe(false);
  });

  it("only matches a general section when allowGeneralFallback is enabled", () => {
    const student: CohortIdentity = {
      course_id: "course-1",
      major_id: "major-a",
      year_level: "1st Year",
      section: "A",
    };
    const generalSection = makeSection("sec-general", { major_id: null });

    expect(matchesCohort(student, generalSection)).toBe(false);
    expect(
      matchesCohort(student, generalSection, { allowGeneralFallback: true }),
    ).toBe(true);
  });
});

describe("findSectionForStudent", () => {
  it("prefers an exact major match over a general section", () => {
    const general = makeSection("sec-general", { major_id: null });
    const exact = makeSection("sec-exact", { major_id: "major-a" });

    const matched = findSectionForStudent(
      {
        course_id: "course-1",
        major_id: "major-a",
        year_level: "1st Year",
        section: "A",
      },
      [general, exact],
    );

    expect(matched).toEqual(exact);
  });

  it("falls back to a general section when a student has a major with no dedicated section", () => {
    const general = makeSection("sec-general", { major_id: null });
    const otherMajor = makeSection("sec-other", { major_id: "major-b" });

    const matched = findSectionForStudent(
      {
        course_id: "course-1",
        major_id: "major-a",
        year_level: "1st Year",
        section: "A",
      },
      [otherMajor, general],
    );

    expect(matched).toEqual(general);
  });

  it("does not match a student without a major to a major-specific section", () => {
    const majorOnly = makeSection("sec-major", { major_id: "major-a" });

    expect(
      findSectionForStudent(
        {
          course_id: "course-1",
          major_id: null,
          year_level: "1st Year",
          section: "A",
        },
        [majorOnly],
      ),
    ).toBeNull();
  });
});

describe("countStudentsBySection", () => {
  it("counts fallback students in the general section without double-counting exact matches", () => {
    const general = makeSection("sec-general", { major_id: null });
    const exactMajorA = makeSection("sec-major-a", { major_id: "major-a" });
    const secondYearGeneral = makeSection("sec-2a-general", {
      major_id: null,
      year_level: "2nd Year",
    });

    const students: CohortIdentity[] = [
      // Exact match -> counted only in sec-major-a, NOT sec-general.
      {
        course_id: "course-1",
        major_id: "major-a",
        year_level: "1st Year",
        section: "A",
      },
      // No dedicated section for major-b in 1st Year A -> falls back to sec-general.
      {
        course_id: "course-1",
        major_id: "major-b",
        year_level: "1st Year",
        section: "A",
      },
      // General student -> exact match in sec-general.
      {
        course_id: "course-1",
        major_id: null,
        year_level: "1st Year",
        section: "A",
      },
      // Student with major-a in 2nd Year A -> falls back to sec-2a-general.
      {
        course_id: "course-1",
        major_id: "major-a",
        year_level: "2nd Year",
        section: "A",
      },
      // Incomplete cohort -> ignored.
      {
        course_id: "course-1",
        major_id: "major-a",
        year_level: "1st Year",
        section: null,
      },
    ];

    const counts = countStudentsBySection(students, [
      general,
      exactMajorA,
      secondYearGeneral,
    ]);

    expect(counts.get("sec-major-a")).toBe(1);
    expect(counts.get("sec-general")).toBe(2);
    expect(counts.get("sec-2a-general")).toBe(1);
  });
});
