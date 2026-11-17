"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { academicYearOptions, SEAT_DESKS, type SeatDesk } from "../constants/seats";
import {
  appointTechForgeAction,
  promoteToPioneerAction,
  revokePioneerAction,
  revokeTechForgeAction,
} from "../action";
import { hasPioneerSeat, hasTechForgeSeat } from "../utils/seats";
import type { Student } from "../types";
import SeatAppointmentFields from "./seat-appointment/SeatAppointmentFields";
import SeatSubmitButton from "./seat-appointment/SeatSubmitButton";
import SeatTrigger from "./seat-appointment/SeatTrigger";
import {
  canAppointSeat,
  seatDeskCopy,
  seatDialogDescription,
} from "./seat-appointment/desk-copy";

interface SeatActionResult {
  success: boolean;
  message?: string;
}

interface SeatAppointmentButtonProps {
  student: Student;
  desk: SeatDesk;
}

/** Membership as each desk defines it: a current term for Pioneers, any row for Tech Forge. */
function isSeatMember(desk: SeatDesk, student: Student) {
  return desk === SEAT_DESKS.PIONEER
    ? hasPioneerSeat(student)
    : hasTechForgeSeat(student);
}

/** The four server actions, picked by desk and by appoint vs revoke. */
function seatActions(
  desk: SeatDesk,
  studentId: string,
  position: string,
  year: string,
) {
  if (desk === SEAT_DESKS.PIONEER) {
    return {
      appoint: () =>
        promoteToPioneerAction({ id: studentId, position, academicYear: year }),
      revoke: () => revokePioneerAction(studentId),
    };
  }

  return {
    appoint: () => appointTechForgeAction({ id: studentId, position }),
    revoke: () => revokeTechForgeAction(studentId),
  };
}

/**
 * Grants or revokes a single seat. Membership lives in `organization_members`,
 * and the server action syncs `profiles.role_id` from the seats that remain,
 * so no role checks are made here.
 */
export default function SeatAppointmentButton({
  student,
  desk,
}: SeatAppointmentButtonProps) {
  const { isAdmin } = useAuth();
  const { label } = seatDeskCopy(desk);
  const router = useRouter();
  const isMember = isSeatMember(desk, student);

  const defaultYear = academicYearOptions()[0]?.value ?? "";
  const [open, setOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [position, setPosition] = useState("");
  const [year, setYear] = useState(defaultYear);

  if (!isAdmin) return null;

  const resetForm = () => {
    setPosition("");
    setYear(defaultYear);
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) resetForm();
    setOpen(next);
  };

  const run = async (action: () => Promise<SeatActionResult>) => {
    setIsPending(true);
    try {
      const result = await action();
      if (!result.success) {
        throw new Error(result.message || "An unexpected error occurred.");
      }
      toast.success(result.message ?? "Seat updated.");
      setOpen(false);
      resetForm();
      // The seat badges are server-rendered from `organization_members`, so the
      // roster has to be re-fetched for the cell to reflect the new membership.
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "An unexpected error occurred.",
      );
    } finally {
      setIsPending(false);
    }
  };

  const actions = seatActions(desk, student.id, position, year);
  const fullName = `${student.first_name} ${student.last_name}`;
  const actionLabel = isMember ? "Revoke" : "Appoint";
  const canSubmit = !isPending && (isMember || canAppointSeat(desk, position, year));

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <SeatTrigger desk={desk} isMember={isMember} />
      </DialogTrigger>
      <DialogContent className="sm:max-w-md flex flex-col">
        <DialogHeader>
          <DialogTitle className="font-grotesque text-base font-bold uppercase leading-none tracking-wide text-foreground">
            {actionLabel} {label} Seat
          </DialogTitle>
          <DialogDescription className="font-teletype text-xs italic leading-relaxed text-muted-foreground">
            {seatDialogDescription(desk, isMember, fullName)}
          </DialogDescription>
        </DialogHeader>

        {!isMember && (
          <SeatAppointmentFields
            desk={desk}
            position={position}
            year={year}
            disabled={isPending}
            onPositionChange={setPosition}
            onYearChange={setYear}
          />
        )}

        <DialogFooter className="border-t border-foreground/30 pt-2">
          <SeatSubmitButton
            desk={desk}
            isMember={isMember}
            isPending={isPending}
            disabled={!canSubmit}
            onClick={() => run(isMember ? actions.revoke : actions.appoint)}
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
