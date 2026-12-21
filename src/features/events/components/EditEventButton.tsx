"use client";

import { useState, useEffect, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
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
import { toast } from "sonner";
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
      void getEventCategoriesAction()
        .then((result) => {
          if (!result.success) {
            console.error("Could not load event categories:", result.error);
            toast.error("Could not load event categories.");
            return;
          }
          setCategories(result.data);
        })
        .catch((error: unknown) => {
          console.error("Could not load event categories:", error);
          toast.error("Could not load event categories.");
        });
    }
  }, [open, categories.length]);

  if (!isAdmin) return null;

  // A caller-supplied className restyles the trigger (e.g. on dark bands), so
  // start from the neutral ghost variant instead of the outlined default.
  const defaultTrigger =
    variant === "icon" ? (
      <Button
        type="button"
        variant={className ? "ghost" : "outline"}
        size="icon"
        title="Edit Event"
        aria-label="Edit Event"
        className={className}
      >
        <Pencil />
      </Button>
    ) : (
      <Button
        type="button"
        variant={className ? "ghost" : "outline"}
        size={variant === "press" ? "lg" : "default"}
        className={className}
      >
        {variant === "press" ? <Edit2 className="text-primary" /> : <Pencil />}
        <span>{variant === "press" ? "EDIT DISPATCH" : "Edit Event"}</span>
      </Button>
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

