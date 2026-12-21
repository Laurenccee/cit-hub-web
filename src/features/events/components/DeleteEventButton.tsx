"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DeleteConfirmDialog } from "@/components/shared/DeleteConfirmDialog";
import { cn } from "@/lib/utils";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { deleteEventAction } from "../action/create-event";
import type { EventItem } from "../types";

interface DeleteEventButtonProps {
  event: EventItem;
  /** Where to land once the dispatch is gone; omit to stay and refresh. */
  redirectTo?: string;
  className?: string;
}

/**
 * Removes an event and its cover image. Admin only, and confirmed first —
 * deleting the dispatch you are reading has no undo.
 */
export default function DeleteEventButton({
  event,
  redirectTo,
  className,
}: DeleteEventButtonProps) {
  const { isAdmin } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);

  async function handleDelete() {
    setIsPending(true);
    try {
      const result = await deleteEventAction(event.id);
      if (!result.success) {
        toast.error(result.message || "Failed to delete the event.");
        return;
      }
      toast.success(result.message ?? "Event deleted.");
      setOpen(false);
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    } catch {
      toast.error("An unexpected error occurred.");
    } finally {
      setIsPending(false);
    }
  }

  if (!isAdmin) return null;

  return (
    <DeleteConfirmDialog
      open={open}
      onOpenChange={setOpen}
      title="Delete Event Dispatch"
      description={
        <>
          Delete <strong>{event.title}</strong>? The dispatch and its cover
          image are removed permanently. This cannot be undone.
        </>
      }
      confirmLabel="Delete"
      isPending={isPending}
      onConfirm={handleDelete}
      trigger={
        <Button
          type="button"
          variant="ghost"
          size="sm"
          title="Delete Event"
          className={cn(
            "h-auto border-background/60 px-2.5 py-1 text-background hover:border-destructive hover:bg-destructive hover:text-white",
            className,
          )}
        >
          <Trash2 />
          <span className="hidden sm:inline">Delete</span>
        </Button>
      }
    />
  );
}
