import { ORGANIZATION_SLUGS } from "../constants/seats";
import type { StudentSeatInput } from "../types";

/**
 * One seat correction queued from the student edit form. Corrections only ever
 * move an existing membership — membership itself is granted by the appoint
 * actions, never by this form.
 */
export interface SeatCorrection {
  /** `organization_members.id` of the membership being corrected. */
  seatId: string;
  /** `organizations.slug` of the desk that owns the seat. */
  slug: string;
  /** Printed desk name, used in the error copy. */
  deskLabel: string;
  position: string;
  /** Term seats carry a year; whole-stay memberships leave it undefined. */
  academicYear?: string;
}

/**
 * A Pioneer correction needs all three fields: the row, the new seat, and the
 * term. A half-filled trio is ignored so a partially hydrated form cannot
 * write a seat without its year.
 */
function pioneerCorrection(data: StudentSeatInput): SeatCorrection | null {
  if (!data.pioneerSeatId || !data.pioneerPosition || !data.pioneerYear) {
    return null;
  }
  return {
    seatId: data.pioneerSeatId,
    slug: ORGANIZATION_SLUGS.PIONEER,
    deskLabel: "Pioneer",
    position: data.pioneerPosition,
    academicYear: data.pioneerYear,
  };
}

/** Tech Forge membership runs the whole college stay, so it carries no year. */
function techForgeCorrection(data: StudentSeatInput): SeatCorrection | null {
  if (!data.techForgeSeatId || !data.techForgePosition) return null;
  return {
    seatId: data.techForgeSeatId,
    slug: ORGANIZATION_SLUGS.TECH_FORGE,
    deskLabel: "Tech Forge",
    position: data.techForgePosition,
  };
}

/**
 * The seat corrections a submitted edit implies. A student may hold one seat
 * per desk, so at most one correction per desk comes back.
 */
export function planSeatCorrections(
  data: StudentSeatInput,
): SeatCorrection[] {
  return [pioneerCorrection(data), techForgeCorrection(data)].filter(
    (correction): correction is SeatCorrection => correction !== null,
  );
}
