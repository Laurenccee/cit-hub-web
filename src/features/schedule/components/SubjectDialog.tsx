"use client";

import { useState } from "react";
import { toast } from "sonner";
import { BookOpen } from "lucide-react";

import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatUnits, type Subject } from "../types";
import { createSubjectAction, updateSubjectAction } from "../action";
import {
  DialogDocket,
  Field,
  FormSection,
  ScheduleDialogBody,
  ScheduleDialogContent,
  ScheduleDialogFooter,
  ScheduleDialogHeader,
} from "./DialogFrame";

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
  const [code, setCode] = useState(subject?.code ?? "");
  const [name, setName] = useState(subject?.name ?? "");
  const [units, setUnits] = useState(String(subject?.units ?? 3));
  const isEdit = !!subject;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    const trimmedCode = code.trim().toUpperCase();
    const trimmedName = name.trim();
    const parsedUnits =
      Math.round(Number.parseFloat(units) * 100) / 100;

    if (trimmedCode.length < 2) {
      toast.error("Subject code is required");
      return;
    }
    if (trimmedName.length < 2) {
      toast.error("Subject name is required");
      return;
    }
    if (!Number.isFinite(parsedUnits) || parsedUnits <= 0) {
      toast.error("Credit units must be a positive number");
      return;
    }
    if (parsedUnits > 24) {
      toast.error("Credit units cannot exceed 24");
      return;
    }

    setIsPending(true);
    try {
      const result =
        isEdit && subject
          ? await updateSubjectAction({
              id: subject.id,
              code: trimmedCode,
              name: trimmedName,
              units: parsedUnits,
            })
          : await createSubjectAction({
              code: trimmedCode,
              name: trimmedName,
              units: parsedUnits,
            });

      if (!result.success) {
        toast.error("Could not save subject", {
          description: result.message,
        });
        return;
      }

      toast.success(isEdit ? "Subject updated" : "Subject added to catalog", {
        description: `${trimmedCode} — ${trimmedName} (${formatUnits(
          parsedUnits,
        )} units)`,
      });
      onSuccess();
      onOpenChange(false);
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <ScheduleDialogContent className="sm:max-w-140">
        <ScheduleDialogHeader
          icon={BookOpen}
          eyebrow={isEdit ? "Catalog Revision" : "Registrar Form 2"}
          title={isEdit ? "Amend Subject Record" : "Register New Subject"}
          description={
            isEdit
              ? `Revise the catalog entry for ${subject?.code ?? "this subject"}.`
              : "Add a subject to the college catalog before assigning it to a class."
          }
          meta="College catalog"
        />

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <ScheduleDialogBody className="space-y-6">
            <FormSection index="1" title="Catalog Entry">
              <div className="grid gap-3 sm:grid-cols-3">
                <Field
                  label="Code"
                  htmlFor="subject-code"
                  hint="Short catalog key."
                >
                  <Input
                    id="subject-code"
                    value={code}
                    onChange={(event) => setCode(event.target.value)}
                    placeholder="AT-101"
                    className="uppercase"
                    autoComplete="off"
                  />
                </Field>

                <Field
                  label="Subject Name"
                  htmlFor="subject-name"
                  className="sm:col-span-2"
                >
                  <Input
                    id="subject-name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Thermodynamics & Machine Tooling"
                  />
                </Field>
              </div>

              <Field
                label="Credit Units"
                htmlFor="subject-units"
                hint="Fractions are allowed — e.g. 4.25."
              >
                <Input
                  id="subject-units"
                  type="number"
                  inputMode="decimal"
                  step={0.25}
                  min={0.25}
                  max={24}
                  value={units}
                  onChange={(event) => setUnits(event.target.value)}
                  className="w-full"
                />
              </Field>
            </FormSection>

            <DialogDocket
              rows={[
                { label: "Code", value: code.trim().toUpperCase() || "—" },
                { label: "Credits", value: units ? `${formatUnits(Number.parseFloat(units))} units` : "—" },
                { label: "Name", value: name.trim() || "Not set" },
              ]}
              footer={
                isEdit
                  ? `Revising ${subject?.code ?? "this subject"} in the catalog`
                  : "New catalog entry · available for class assignment immediately"
              }
            />
          </ScheduleDialogBody>

          <ScheduleDialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving…" : isEdit ? "Save Subject" : "Add Subject"}
            </Button>
          </ScheduleDialogFooter>
        </form>
      </ScheduleDialogContent>
    </Dialog>
  );
}
