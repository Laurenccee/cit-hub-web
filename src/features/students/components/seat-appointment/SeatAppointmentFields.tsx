"use client";

import { Select } from "@/components/ui/select";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  academicYearOptions,
  positionOptions,
  type SeatDesk,
} from "../../constants/seats";
import { seatDeskCopy } from "./desk-copy";

interface SeatAppointmentFieldsProps {
  desk: SeatDesk;
  position: string;
  year: string;
  disabled: boolean;
  onPositionChange: (position: string) => void;
  onYearChange: (year: string) => void;
}

const labelClass = "font-teletype text-xs font-bold uppercase tracking-wider";

/**
 * The appoint form: the seat list, plus the academic year for term-scoped
 * desks. Both lists are fixed vocabularies mirrored in `organization_roles`.
 */
export default function SeatAppointmentFields({
  desk,
  position,
  year,
  disabled,
  onPositionChange,
  onYearChange,
}: SeatAppointmentFieldsProps) {
  const { termScoped } = seatDeskCopy(desk);

  return (
    <div className="flex flex-col gap-3">
      <Field>
        <FieldLabel htmlFor={`${desk}-seat-position`} className={labelClass}>
          Seat
        </FieldLabel>
        <Select
          id={`${desk}-seat-position`}
          value={position}
          disabled={disabled}
          onChange={(event) => onPositionChange(event.target.value)}
        >
          <option value="" disabled>
            Select a seat
          </option>
          {positionOptions(desk).map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </Field>

      {termScoped && (
        <Field>
          <FieldLabel htmlFor={`${desk}-seat-year`} className={labelClass}>
            Academic year
          </FieldLabel>
          <Select
            id={`${desk}-seat-year`}
            value={year}
            disabled={disabled}
            onChange={(event) => onYearChange(event.target.value)}
          >
            {academicYearOptions().map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <FieldDescription className="font-press-serif text-xs italic">
            The term the seat is held for.
          </FieldDescription>
        </Field>
      )}
    </div>
  );
}
