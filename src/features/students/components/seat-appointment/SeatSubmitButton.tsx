"use client";

import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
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
      {isPending ? <Loader2 size={16} className="animate-spin" /> : text}
    </Button>
  );
}
