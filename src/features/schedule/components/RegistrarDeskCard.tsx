"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type {
  ClassSchedule,
  ClassSection,
  StudentOption,
  Subject,
} from "../types";

interface RegistrarDeskCardProps {
  classSections: ClassSection[];
  subjects: Subject[];
  students: StudentOption[];
  allSchedules: ClassSchedule[];
  onCreateSection: () => void;
  onCreateSubject: () => void;
  onCreateAssignment: () => void;
  onCreateEnrollment: () => void;
}

/**
 * The registrar's create desk. Steps run in dependency order — a class section
 * and the subject catalog exist before anything can be assigned or enrolled —
 * and the first unmet step is marked "Next" so the entry point is obvious.
 */
export default function RegistrarDeskCard({
  classSections,
  subjects,
  students,
  allSchedules,
  onCreateSection,
  onCreateSubject,
  onCreateAssignment,
  onCreateEnrollment,
}: RegistrarDeskCardProps) {
  const nextStep: string | null =
    classSections.length === 0
      ? "section"
      : subjects.length === 0
        ? "subject"
        : allSchedules.length === 0
          ? "assignment"
          : null;

  const steps: Array<{
    key: string;
    step: string;
    label: string;
    detail: string;
    onClick: () => void;
    disabled: boolean;
    isNext: boolean;
  }> = [
    {
      key: "section",
      step: "1",
      label: "Class Section",
      detail:
        classSections.length === 0
          ? "Create the cohort: course, major, year, section."
          : `${classSections.length} class ${
              classSections.length === 1 ? "section" : "sections"
            } on file.`,
      onClick: onCreateSection,
      disabled: false,
      isNext: nextStep === "section",
    },
    {
      key: "subject",
      step: "2",
      label: "Subject",
      detail:
        subjects.length === 0
          ? "Register the subjects this class will take."
          : `${subjects.length} ${
              subjects.length === 1 ? "subject" : "subjects"
            } in the catalog.`,
      onClick: onCreateSubject,
      disabled: false,
      isNext: nextStep === "subject",
    },
    {
      key: "assignment",
      step: "3",
      label: "Assign Subject",
      detail:
        classSections.length === 0
          ? "Locked until step 1 creates a class section."
          : subjects.length === 0
            ? "Locked until step 2 registers a subject."
            : allSchedules.length === 0
              ? "Put a subject on the class timetable with its weekly slots."
              : `${allSchedules.length} weekly ${
                  allSchedules.length === 1 ? "slot" : "slots"
                } scheduled.`,
      onClick: onCreateAssignment,
      disabled: classSections.length === 0 || subjects.length === 0,
      isNext: nextStep === "assignment",
    },
    {
      key: "enrollment",
      step: "4",
      label: "Enroll Student",
      detail:
        subjects.length === 0
          ? "Locked until step 2 registers a subject."
          : students.length === 0
            ? "Locked until a student record exists."
            : "Optional: sit-in, added, or dropped subject for irregular students.",
      onClick: onCreateEnrollment,
      disabled: students.length === 0 || subjects.length === 0,
      isNext: false,
    },
  ];

  return (
    <section className="space-y-2 border-2 border-foreground bg-card p-3 press-shadow sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="w-fit bg-foreground px-2 py-0.5 font-teletype text-[9px] font-bold tracking-wider text-background uppercase">
            Registrar Controls
          </span>
          <h3 className="mt-0.5 font-grotesque text-base font-bold tracking-tight text-foreground uppercase">
            Class, subject & student exception desk
          </h3>
        </div>
        <Badge
          variant="default"
          size="sm"
          className="font-teletype text-[8px] font-bold uppercase"
        >
          Admin access
        </Badge>
      </div>

      <div className="grid gap-1 sm:grid-cols-2 xl:grid-cols-4">
        {steps.map((entry) => (
          <Button
            key={entry.key}
            type="button"
            variant="ghost"
            onClick={entry.onClick}
            disabled={entry.disabled}
            aria-current={entry.isNext ? "step" : undefined}
            className={cn(
              "h-auto w-full items-start justify-start gap-2 border-2 border-foreground px-2 py-2 text-left whitespace-normal",
              entry.isNext
                ? "bg-primary text-primary-foreground hover:bg-primary/90 disabled:bg-secondary disabled:text-muted-foreground"
                : "bg-card text-foreground hover:bg-secondary",
            )}
          >
            <span
              className={cn(
                "mt-0.5 flex size-5 shrink-0 items-center justify-center border-2 font-teletype text-[9px] font-bold",
                entry.isNext
                  ? "border-primary-foreground/60 bg-primary-foreground/15 text-primary-foreground"
                  : "border-foreground bg-secondary text-primary",
              )}
            >
              {entry.step}
            </span>
            <span className="min-w-0">
              <span className="flex flex-wrap items-center gap-1">
                <span className="font-teletype text-[9px] font-bold tracking-widest uppercase">
                  {entry.label}
                </span>
                {entry.isNext ? (
                  <span className="border border-primary-foreground/60 px-1 font-teletype text-[8px] font-bold tracking-widest uppercase">
                    Next
                  </span>
                ) : null}
              </span>
              <span
                className={cn(
                  "mt-0.5 block font-press-serif text-[9px] normal-case italic leading-snug",
                  entry.isNext
                    ? "text-primary-foreground/85"
                    : "text-muted-foreground",
                )}
              >
                {entry.detail}
              </span>
            </span>
          </Button>
        ))}
      </div>

      <p className="border-t border-dashed border-foreground/30 pt-1.5 font-press-serif text-[9px] italic text-muted-foreground">
        {nextStep === "section"
          ? "Start at step 1. A class section is the cohort that every subject, timetable slot, and student exception hangs from."
          : nextStep === "subject"
            ? "The class section is ready. Step 2 registers the catalog subjects before step 3 or step 4 can use them."
            : nextStep === "assignment"
              ? "Cohort and catalog are ready. Step 3 puts a subject on the class timetable; step 4 records irregular-student exceptions."
              : "The class timetable is published. Add more slots in step 3, or record an irregular-student exception in step 4."}
      </p>
    </section>
  );
}
