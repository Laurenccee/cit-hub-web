/**
 * Shared cohort-membership rules for class sections, student timetable
 * resolution, and schedule filtering.
 */

export interface CohortIdentity {
  course_id?: string | null;
  major_id?: string | null;
  year_level?: string | null;
  section?: string | null;
}

export interface CohortTarget {
  course_id?: string | null;
  major_id?: string | null;
  year_level: string;
  section: string;
}

function normalizeId(value: string | null | undefined): string | null {
  return value || null;
}

/**
 * True when a student or filter cohort matches a section or schedule row.
 * When `allowGeneralFallback` is enabled, a cohort with a major also matches a
 * general section (`major_id` null) for the same course, year, and section.
 */
export function matchesCohort(
  cohort: CohortIdentity,
  target: CohortTarget,
  options: { allowGeneralFallback?: boolean } = {},
): boolean {
  if (!cohort.year_level || !cohort.section) return false;
  if (normalizeId(target.course_id) !== normalizeId(cohort.course_id)) {
    return false;
  }
  if (target.year_level !== cohort.year_level) return false;
  if (target.section !== cohort.section) return false;

  const cohortMajor = normalizeId(cohort.major_id);
  const targetMajor = normalizeId(target.major_id);
  if (targetMajor === cohortMajor) return true;

  return Boolean(
    options.allowGeneralFallback && cohortMajor && targetMajor === null,
  );
}

/**
 * Resolve the single class section a student belongs to: exact
 * course + major + year + section first, falling back to a general section
 * (`major_id` null) when the student has a major but no major-specific section exists.
 */
export function findSectionForStudent<T extends CohortTarget>(
  student: CohortIdentity,
  sections: readonly T[],
): T | null {
  if (!student.year_level || !student.section) return null;

  const exact = sections.find((section) => matchesCohort(student, section));
  if (exact) return exact;

  if (!normalizeId(student.major_id)) return null;

  return (
    sections.find((section) =>
      matchesCohort(student, section, { allowGeneralFallback: true }),
    ) ?? null
  );
}

/**
 * Count how many students resolve to each class section using the shared
 * exact-then-general-major membership rule so counts match timetable resolution.
 */
export function countStudentsBySection<T extends CohortTarget & { id: string }>(
  students: readonly CohortIdentity[],
  sections: readonly T[],
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const student of students) {
    const matched = findSectionForStudent(student, sections);
    if (matched) {
      counts.set(matched.id, (counts.get(matched.id) ?? 0) + 1);
    }
  }
  return counts;
}
