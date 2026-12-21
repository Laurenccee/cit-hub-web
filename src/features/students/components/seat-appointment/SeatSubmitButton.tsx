"use client";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { SeatDesk } from "../../constants/seats";
import { seatDeskCopy } from "./desk-copy";

interface SeatSubmitButtonProps {
  desk: SeatDesk;
  isMember: boolean;
  isPending: boolean;
  disabled: boolean;
  onClick: () => void;
}

/** The dialog's single action: appoint when empty, revoke when seated. */
export default function SeatSubmitButton({
  desk,
  isMember,
  isPending,
  disabled,
  onClick,
}: SeatSubmitButtonProps) {
  const { label } = seatDeskCopy(desk);
  const text = isMember ? `Revoke ${label}` : `Appoint ${label}`;

  return (
    <Button
      type="button"
      variant={isMember ? "destructive" : "default"}
      disabled={disabled}
      onClick={onClick}
    >
      {isPending ? <Spinner /> : text}
    </Button>
  );
}
