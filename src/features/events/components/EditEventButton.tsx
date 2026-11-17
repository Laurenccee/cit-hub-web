"use client";

import { useState, useEffect, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Edit2, Pencil } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import type { EventCategory, EventItem } from "../types";
import { getEventCategoriesAction } from "../action/create-event";

const CreateEventDialogBody = dynamic(() => import("./CreateEventDialogBody"), {
  ssr: false,
  loading: () => <Skeleton className="h-96 w-full" />,
});

interface EditEventButtonProps {
  event: EventItem;
  categories?: EventCategory[];
  children?: ReactNode;
  className?: string;
  variant?: "button" | "icon" | "press";
}

export default function EditEventButton({
  event,
  categories: initialCategories,
  children,
  className,
  variant = "press",
}: EditEventButtonProps) {
  const { isAdmin } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [categories, setCategories] = useState<EventCategory[]>(initialCategories ?? []);

  useEffect(() => {
    if (open && categories.length === 0) {
      void getEventCategoriesAction().then(setCategories);
    }
  }, [open, categories.length]);

  if (!isAdmin) return null;

  const defaultTrigger =
    variant === "icon" ? (
      <button
        type="button"
        title="Edit Event"
        className={
          className ??
          "border-2 border-foreground bg-card p-1.5 transition-colors hover:bg-primary hover:text-primary-foreground"
        }
      >
        <Pencil className="h-3.5 w-3.5" />
      </button>
    ) : variant === "press" ? (
      <button
        type="button"
        className={
          className ??
          "flex items-center gap-1.5 border-2 border-foreground bg-card px-4 py-2 font-teletype text-xs font-bold uppercase tracking-wider text-foreground transition-colors hover:bg-foreground hover:text-background press-shadow-sm"
        }
      >
        <Edit2 className="h-3.5 w-3.5 text-primary" />
        <span>EDIT DISPATCH</span>
      </button>
    ) : (
      <button
        type="button"
        className={
          className ??
          "flex h-8 items-center gap-1.5 border-2 border-foreground bg-card px-3 font-teletype text-[11px] font-bold uppercase tracking-widest text-foreground transition-colors hover:bg-foreground hover:text-background press-shadow-sm"
        }
      >
        <Pencil className="h-3.5 w-3.5" />
        <span>Edit Event</span>
      </button>
    );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children ?? defaultTrigger}</DialogTrigger>
      <DialogContent className="sm:max-w-180 max-h-[90vh] overflow-y-auto p-6">
        <DialogHeader className="border-b-2 border-foreground pb-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center border-2 border-foreground bg-secondary text-primary">
              <Pencil className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="font-grotesque text-xl font-bold uppercase leading-none tracking-wide">
                Edit Event Dispatch
              </DialogTitle>
              <DialogDescription className="mt-1.5 font-teletype text-2xs uppercase tracking-widest text-muted-foreground">
                Update the official details, schedule, location, or cover image for this dispatch.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        {open && (
          <CreateEventDialogBody
            event={event}
            mode="update"
            categories={categories}
            onClose={() => setOpen(false)}
            onSuccess={() => {
              setOpen(false);
              router.refresh();
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

