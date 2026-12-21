"use client";

import { useState } from "react";
import { Nfc } from "lucide-react";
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
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Input } from "@/components/ui/input";
import { linkStudentRfidAction } from "../action";

interface RfidLinkButtonProps {
  studentId: string;
  studentName: string;
}

export default function RfidLinkButton({
  studentId,
  studentName,
}: RfidLinkButtonProps) {
  const [open, setOpen] = useState(false);
  const [uid, setUid] = useState("");
  const [isPending, setIsPending] = useState(false);

  const submitUid = async (value: string) => {
    const trimmed = value.trim();
    if (!trimmed || isPending) return;
    setIsPending(true);
    try {
      const result = await linkStudentRfidAction(studentId, trimmed);
      if (!result.success) throw new Error(result.message);
      toast.success(result.message);
      setOpen(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to link RFID card.",
      );
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setUid("");
      }}
    >
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`RFID credential for ${studentName}`}
          className="text-muted-foreground hover:text-foreground"
        >
          <Nfc className="h-3 w-3" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-grotesque text-base font-bold uppercase leading-none tracking-wide text-foreground">
            Scan RFID Card
          </DialogTitle>
          <DialogDescription className="font-teletype text-xs italic leading-relaxed text-muted-foreground">
            Tap {studentName}&apos;s card on the reader, or type the UID manually.
          </DialogDescription>
        </DialogHeader>
        <Input
          autoFocus
          value={uid}
          disabled={isPending}
          placeholder="Waiting for card scan..."
          onChange={(e) => setUid(e.target.value)}
          onKeyDown={(e) => {
            // USB HID readers emit the card UID as keystrokes terminated by Enter.
            if (e.key === "Enter") {
              e.preventDefault();
              submitUid(uid);
            }
          }}
          className="border-2 border-foreground bg-background focus:border-primary focus:outline-none"
        />
        <DialogFooter className="border-t border-foreground/30 pt-2">
          <Button
            type="button"
            onClick={() => submitUid(uid)}
            disabled={isPending || !uid.trim()}
          >
            {isPending ? (
              <Spinner />
            ) : (
              "Link Card"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
