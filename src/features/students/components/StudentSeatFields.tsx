"use client";

import type { Control, FieldValues } from "react-hook-form";
import ComboboxField from "@/components/shared/forms/ComboboxField";
import { Badge } from "@/components/ui/badge";
import {
  academicYearOptions,
  positionOptions,
  SEAT_DESKS,
  type SeatDesk,
  type SeatOption,
} from "../constants/seats";

interface StudentSeatFieldsProps {
  desk: SeatDesk;
  control: Control<FieldValues>;
  isPending: boolean;
  /** Current seat values, kept selectable even if they left the fixed list. */
  seat: {
    position: string;
    /** Academic year, for term-scoped Pioneer seats. */
    term?: string | null;
    /** Appointment year, printed for whole-stay Tech Forge seats. */
    since?: string | null;
  };
}

/** Keeps a stored value selectable when it is not in the fixed option list. */
function withStoredOption(options: SeatOption[], stored?: string | null) {
  if (!stored || options.some((option) => option.value === stored)) {
    return options;
  }
  return [{ value: stored, label: stored }, ...options];
}

/**
 * Seat placement for a student who already holds a Pioneer or Tech Forge seat.
 * Membership itself is granted from the registry row, so these fields never
 * create or remove a seat — they only correct the seat a student already has.
 */
export function StudentSeatFields({
  desk,
  control,
  isPending,
  seat,
}: StudentSeatFieldsProps) {
  const isPioneer = desk === SEAT_DESKS.PIONEER;
  const fieldPrefix = isPioneer ? "pioneer" : "techForge";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2 border-2 border-dashed border-foreground/40 bg-secondary px-2 py-1.5">
        <Badge variant="default" size="sm">
          {isPioneer ? "Pioneer Guild" : "Tech Forge"}
        </Badge>
        <span className="font-press-serif text-[11px] italic text-muted-foreground">
          {isPioneer
            ? "Elected seat for the current academic year."
            : seat.since
              ? `Member since ${seat.since}.`
              : "Membership runs for the whole college stay."}
        </span>
      </div>

      <ComboboxField
        name={`${fieldPrefix}Position`}
        label={isPioneer ? "Seat" : "Tech Forge seat"}
        placeholder="Select a seat"
        searchPlaceholder="Search seats..."
        options={withStoredOption(positionOptions(desk), seat.position)}
        valueKey="value"
        labelKey="label"
        control={control}
        isPending={isPending}
      />

      {isPioneer && (
        <ComboboxField
          name="pioneerYear"
          label="Academic year"
          placeholder="Select an academic year"
          searchPlaceholder="Search years..."
          options={withStoredOption(academicYearOptions(), seat.term)}
          valueKey="value"
          labelKey="label"
          control={control}
          isPending={isPending}
          description="The term this seat was won."
        />
      )}
    </div>
  );
}
