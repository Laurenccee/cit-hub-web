"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar } from "lucide-react";
import type { CreateEventDialogProps } from "../types";

const CreateEventDialogBody = dynamic(() => import("./CreateEventDialogBody"), {
  ssr: false,
  loading: () => <Skeleton className="h-96 w-full" />,
});

export default function CreateEventDialog({
  children,
  categories,
}: CreateEventDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-180 max-h-[90vh] overflow-y-auto p-6">
        <DialogHeader className="border-b-2 border-foreground pb-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center border-2 border-foreground bg-secondary text-primary">
              <Calendar className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="font-grotesque text-xl font-bold uppercase leading-none tracking-wide">
                Create New Event
              </DialogTitle>
              <DialogDescription className="mt-1.5 font-teletype text-2xs uppercase tracking-widest text-muted-foreground">
                Fill in the details below. Required fields are marked with *
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        {open && (
          <CreateEventDialogBody
            categories={categories}
            onClose={() => setOpen(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
