import { academicYearAliases } from "@/utils/formatters";
import { ORGANIZATION_SLUGS } from "../constants/seats";
import type { OrganizationMemberRow, SeatPlacement, Student } from "../types";

/** Active memberships in one organization, newest member row first. */
function membersFor(student: Student, slug: string): OrganizationMemberRow[] {
  return (student.organization_members ?? []).filter(
    (member) =>
      member.is_active &&
      member.organization_roles?.organizations?.slug === slug,
  );
}

function toPlacement(member: OrganizationMemberRow): SeatPlacement | null {
  const position = member.organization_roles?.name;
  if (!position) return null;

  return {
    id: member.id,
    position,
    academicYear: member.academic_year,
    since: member.joined_at
      ? String(new Date(member.joined_at).getFullYear())
      : null,
  };
}

/**
 * The Pioneer seat the edit form should show: the current term's seat when it
 * exists, otherwise the most recent one on file.
 */
export function resolvePioneerSeat(student: Student): SeatPlacement | null {
  const members = membersFor(student, ORGANIZATION_SLUGS.PIONEER);
  if (members.length === 0) return null;

  const aliases = academicYearAliases();
  const current = members.find(
    (member) =>
      member.academic_year !== null && aliases.includes(member.academic_year),
  );
  if (current) return toPlacement(current);

  const [latest] = [...members].sort((a, b) =>
    (b.academic_year ?? "").localeCompare(a.academic_year ?? ""),
  );
  return latest ? toPlacement(latest) : null;
}

/** Tech Forge membership is one row per student for the whole college stay. */
export function resolveTechForgeSeat(student: Student): SeatPlacement | null {
  const member = membersFor(student, ORGANIZATION_SLUGS.TECH_FORGE)[0];
  return member ? toPlacement(member) : null;
}

/**
 * Membership, as opposed to seat history: a past Pioneer term does not make
 * the student a Pioneer today, so only the current academic year counts.
 */
export function hasPioneerSeat(student: Student): boolean {
  const aliases = academicYearAliases();
  return membersFor(student, ORGANIZATION_SLUGS.PIONEER).some(
    (member) =>
      member.academic_year !== null && aliases.includes(member.academic_year),
  );
}

export function hasTechForgeSeat(student: Student): boolean {
  return membersFor(student, ORGANIZATION_SLUGS.TECH_FORGE).length > 0;
}
