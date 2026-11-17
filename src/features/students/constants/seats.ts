/**
 * Seat vocabulary for the two student desks. Titles and terms are fixed lists
 * on purpose: they are edited through comboboxes, so the values stay tidy and
 * the rosters stay sortable.
 *
 * `PIONEER_POSITIONS` / `TECH_FORGE_POSITIONS` mirror the rows seeded into
 * `public.organization_roles` by 20261116000300_organizations.sql. Changing a
 * list means changing both the constant (dropdowns) and the seed (role ids).
 */

export const SEAT_DESKS = {
  PIONEER: "pioneer",
  TECH_FORGE: "tech_forge",
} as const;

export type SeatDesk = (typeof SEAT_DESKS)[keyof typeof SEAT_DESKS];

/** `public.organizations.slug` values, one per desk. */
export const ORGANIZATION_SLUGS = {
  PIONEER: "pioneers",
  TECH_FORGE: "tech-forge",
} as const;

/** Pioneer Guild / student government seats. */
const PIONEER_POSITIONS = [
  "Governor",
  "Vice-Governor",
  "Secretary",
  "Treasurer",
  "Auditor",
  "Business Manager",
  "Public Information Officer",
  "Board Member",
  "Member",
] as const;

/** Tech Forge seats. */
const TECH_FORGE_POSITIONS = [
  "Lead",
  "Co-Lead",
  "Fabrication Officer",
  "Design Officer",
  "Records Officer",
  "Logistics Officer",
  "Member",
] as const;

export interface SeatOption {
  value: string;
  label: string;
}

function toOptions(values: readonly string[]): SeatOption[] {
  return values.map((value) => ({ value, label: value }));
}

export function positionOptions(desk: SeatDesk): SeatOption[] {
  return toOptions(
    desk === SEAT_DESKS.PIONEER ? PIONEER_POSITIONS : TECH_FORGE_POSITIONS,
  );
}

/** `2026` + `27` → `2026–27`, the label the app prints everywhere. */
function academicYearValue(startYear: number) {
  return `${startYear}–${String((startYear + 1) % 100).padStart(2, "0")}`;
}

/**
 * Academic years for the Pioneer desk: the current one, next year, and the
 * previous `span` years so a late correction still has options.
 */
export function academicYearOptions(span = 2, date = new Date()): SeatOption[] {
  const start =
    date.getMonth() >= 7 ? date.getFullYear() : date.getFullYear() - 1;

  const years = [start, start + 1];
  for (let year = start - 1; year >= start - span; year -= 1) {
    years.push(year);
  }

  return years.map((year) => {
    const value = academicYearValue(year);
    return { value, label: value };
  });
}
