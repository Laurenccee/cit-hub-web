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
          "p-1.5 border border-foreground bg-card hover:bg-primary hover:text-primary-foreground transition-colors"
        }
      >
        <Pencil className="h-3.5 w-3.5" />
      </button>
    ) : variant === "press" ? (
      <button
        type="button"
        className={
          className ??
          "border-2 border-foreground hover:bg-foreground hover:text-background text-foreground px-3 py-1.5 font-[family-name:var(--font-teletype)] text-xs font-bold uppercase tracking-wider transition-colors flex items-center gap-1"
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
          "h-9 px-3 text-xs font-semibold rounded-md border border-input bg-background hover:bg-accent hover:text-accent-foreground flex items-center gap-1.5 transition-colors"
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
        <DialogHeader className="pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Pencil className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-xl font-semibold">
                Edit Event Dispatch
              </DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground mt-0.5">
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

