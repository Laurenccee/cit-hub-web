"use client";

import { forwardRef, type ComponentPropsWithoutRef } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Award01Icon } from "@hugeicons/core-free-icons";
import { Hammer } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SEAT_DESKS, type SeatDesk } from "../../constants/seats";
import { seatDeskCopy } from "./desk-copy";

/** The desk's seal: a laurel for Pioneers, a hammer for Tech Forge. */
function DeskIcon({ desk, className }: { desk: SeatDesk; className: string }) {
  return desk === SEAT_DESKS.PIONEER ? (
    <HugeiconsIcon icon={Award01Icon} className={className} />
  ) : (
    <Hammer className={className} />
  );
}

interface SeatTriggerProps extends ComponentPropsWithoutRef<"button"> {
  desk: SeatDesk;
  isMember: boolean;
}

/**
 * The table cell's control: a filled desk badge once the student holds the
 * seat, otherwise a quiet appoint button.
 */
const SeatTrigger = forwardRef<HTMLButtonElement, SeatTriggerProps>(
  function SeatTrigger({ desk, isMember, ...props }, ref) {
    const { label } = seatDeskCopy(desk);

    if (isMember) {
      return (
        <Badge
          asChild
          variant={desk === SEAT_DESKS.PIONEER ? "default" : "secondary"}
          size="sm"
          className="cursor-pointer gap-1 font-teletype text-micro font-bold uppercase tracking-wider"
        >
          <button
            ref={ref}
            type="button"
            aria-label={`Manage ${label} seat`}
            {...props}
          >
            <DeskIcon desk={desk} className="size-3" />
            {label}
          </button>
        </Badge>
      );
    }

    return (
      <Button
        ref={ref}
        type="button"
        size="icon-sm"
        variant="ghost"
        className="text-muted-foreground hover:text-foreground"
        aria-label={`Appoint to ${label}`}
        {...props}
      >
        <DeskIcon desk={desk} className="h-3 w-3" />
      </Button>
    );
  },
);

export default SeatTrigger;
