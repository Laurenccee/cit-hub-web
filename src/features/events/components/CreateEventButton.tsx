"use client";

import type { ReactNode } from "react";
import CreateEventDialog from "@/features/events/components/CreateEventDialog";
import { Plus } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import type { EventCategory } from "@/features/events/types";
import { Button } from "@/components/ui/button";

export default function CreateEventButton({
  categories,
  children,
  className,
}: {
  categories: EventCategory[];
  children?: ReactNode;
  className?: string;
}) {
  const { isAdmin } = useAuth();
  if (!isAdmin) return null;

  return (
    <CreateEventDialog categories={categories}>
      {children ?? (
        <Button
          className={
            className ??
            "bg-primary hover:bg-primary/90 text-primary-foreground font-[family-name:var(--font-teletype)] text-xs uppercase font-bold px-3 py-1.5 flex items-center gap-1 transition-colors"
          }
          size="lg"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>FILE NOTICE</span>
        </Button>
      )}
    </CreateEventDialog>
  );
}
