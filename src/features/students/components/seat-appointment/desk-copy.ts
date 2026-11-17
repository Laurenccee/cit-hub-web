import { SEAT_DESKS, type SeatDesk } from "../../constants/seats";

/** The two desks' differences, stated once instead of at every branch. */
export interface DeskCopy {
  /** Printed desk name, used in titles and buttons. */
  label: string;
  /** Pioneer seats are term-scoped; Tech Forge runs the whole college stay. */
  termScoped: boolean;
}

const DESK_COPY: Record<SeatDesk, DeskCopy> = {
  [SEAT_DESKS.PIONEER]: { label: "Pioneer", termScoped: true },
  [SEAT_DESKS.TECH_FORGE]: { label: "Tech Forge", termScoped: false },
};

export function seatDeskCopy(desk: SeatDesk): DeskCopy {
  return DESK_COPY[desk];
}

/**
 * The appoint/revoke blurb. Read as data so all four desk × state combinations
 * stay legible instead of turning into a nested ternary in the dialog.
 */
export function seatDialogDescription(
  desk: SeatDesk,
  isMember: boolean,
  name: string,
): string {
  if (seatDeskCopy(desk).termScoped) {
    return isMember
      ? `Remove ${name}'s Pioneer Guild seat for the current academic year. Earlier terms stay on file.`
      : `Appoint ${name} to a Pioneer Guild seat. The seat is published on the Pioneers register.`;
  }

  return isMember
    ? `Remove ${name}'s Tech Forge membership and return them to a student account.`
    : `Appoint ${name} to a Tech Forge seat. Membership lasts the whole college stay.`;
}

/** A seat is always required; term-scoped desks also need the year. */
export function canAppointSeat(
  desk: SeatDesk,
  position: string,
  year: string,
): boolean {
  if (!position) return false;
  return seatDeskCopy(desk).termScoped ? year.length > 0 : true;
}
