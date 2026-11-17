"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod/mini";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Subject } from "../types";

const SubjectFormSchema = z.object({
  id: z.optional(z.string()),
  code: z.string().check(z.minLength(2, "Subject code is required")),
  name: z.string().check(z.minLength(2, "Subject name is required")),
  units: z.number(),
});

interface SubjectDialogProps {
  subject?: Subject | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export default function SubjectDialog({
  subject,
  open,
  onOpenChange,
  onSuccess,
}: SubjectDialogProps) {
  const [isPending, setIsPending] = useState(false);
  const isEdit = !!subject;

  const form = useForm<z.infer<typeof SubjectFormSchema>>({
    resolver: zodResolver(SubjectFormSchema),
    defaultValues: {
      code: subject?.code ?? "",
      name: subject?.name ?? "",
      units: subject?.units ?? 3,
      ...(isEdit ? { id: subject.id } : {}),
    },
  });

  const onSubmit = async (data: z.infer<typeof SubjectFormSchema>) => {
    setIsPending(true);
    try {
      if (isEdit) {
        const { updateSubjectAction } = await import("../action/index");
        const result = await updateSubjectAction({
          id: data.id ?? "",
          code: data.code,
          name: data.name,
          units: data.units,
        });
        if (result.success) {
          onSuccess();
          onOpenChange(false);
        }
      } else {
        const { createSubjectAction } = await import("../action/index");
        const result = await createSubjectAction(data);
        if (result.success) {
          onSuccess();
          onOpenChange(false);
        }
      }
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          {isEdit ? "Edit Subject" : "Create Subject"}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Subject" : "Create Subject"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? `Update the subject ${subject?.code ?? ""}.`
              : "Add a new subject to the catalog."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="code">Subject Code</Label>
            <Input
              id="code"
              {...form.register("code")}
              placeholder="e.g. AT-101"
              disabled={isEdit}
            />
            {form.formState.errors.code && (
              <p className="text-xs font-semibold text-destructive">
                {form.formState.errors.code.message}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="name">Subject Name</Label>
            <Input
              id="name"
              {...form.register("name")}
              placeholder="e.g. Thermodynamics & Machine Tooling"
            />
            {form.formState.errors.name && (
              <p className="text-xs font-semibold text-destructive">
                {form.formState.errors.name.message}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="units">Units</Label>
            <Input
              id="units"
              type="number"
              {...form.register("units")}
              placeholder="3"
            />
          </div>
          {isEdit && (
            <div className="space-y-2">
              <Label htmlFor="id">Subject ID</Label>
              <Input id="id" defaultValue={subject?.id ?? ""} readOnly />
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className="bg-primary hover:bg-primary/90"
            >
              {isPending ? "Saving…" : isEdit ? "Save Changes" : "Create Subject"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
