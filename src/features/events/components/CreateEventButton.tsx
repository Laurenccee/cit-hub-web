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
        <Button className={className} size="lg">
          <Plus />
          <span>File Notice</span>
        </Button>
      )}
    </CreateEventDialog>
  );
}
