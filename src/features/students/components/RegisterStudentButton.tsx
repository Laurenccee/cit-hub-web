"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useAuth } from "@/features/auth/hooks/useAuth";

const RegisterStudentBody = dynamic(() => import("./RegisterStudentBody"), {
  ssr: false,
  loading: () => (
    <div className="h-24 animate-pulse border-2 border-foreground bg-background" />
  ),
});

export default function RegisterStudentButton() {
  const { isAdmin, isPioneer } = useAuth();
  const [open, setOpen] = useState(false);

  if (!isAdmin && !isPioneer) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-1.5">
          <UserPlus className="h-4 w-4" />
          Add New Student
        </Button>
      </DialogTrigger>
      <DialogContent className="lg:max-w-md flex flex-col">
        <DialogHeader>
          <DialogTitle className="font-grotesque text-base font-bold uppercase leading-none tracking-wide text-primary">
            Add New Student
          </DialogTitle>
          <DialogDescription className="font-teletype text-xs italic leading-relaxed text-muted-foreground">
            Fill in the student&apos;s email below. They will receive
            instructions to set up their own profile.
          </DialogDescription>
        </DialogHeader>
        {open && <RegisterStudentBody onClose={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}
