"use client";

import { useState } from "react";
import { toast } from "sonner";
import { CalendarClock } from "lucide-react";

import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import Combobox from "@/components/shared/forms/Combobox";
import type {
  ClassSectionOption,
  ClassSchedule,
  FacultyOption,
  Subject,
} from "../types";
import type { AssignmentPrefill } from "../utils/schedule-dialog-state";
import { DAYS_OF_WEEK, SUBJECT_TYPES, formatUnits } from "../types";
import {
  createSubjectAssignmentAction,
  updateSubjectAssignmentAction,
} from "../action";
import {
  DialogDocket,
  Field,
  FormSection,
  PrerequisiteNotice,
  ScheduleDialogBody,
  ScheduleDialogContent,
  ScheduleDialogFooter,
  ScheduleDialogHeader,
  fieldLabel,
} from "./DialogFrame";

const DAYS = DAYS_OF_WEEK;

/** Half-hour options from 06:00 to 20:00. */
const TIME_OPTIONS: string[] = Array.from({ length: 29 }, (_, index) => {
  const minutes = 6 * 60 + index * 30;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
});

function formatTime(value: string): string {
  const [hour, minute] = value.split(":").map(Number);
  const suffix = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}:${String(minute).padStart(2, "0")} ${suffix}`;
}

interface Slot {
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  subjectType: "lecture" | "laboratory";
  room: string;
}

interface SubjectAssignmentDialogProps {
  assignment?: ClassSchedule | null;
  prefill?: AssignmentPrefill;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  classSections: ClassSectionOption[];
  subjects: Subject[];
  faculty: FacultyOption[];
  defaultAcademicYear: string;
  onOpenClassSectionDialog?: () => void;
  onOpenSubjectDialog?: () => void;
}

export default function SubjectAssignmentDialog({
  assignment,
  prefill,
  open,
  onOpenChange,
  onSuccess,
  classSections,
  subjects,
  faculty,
  defaultAcademicYear,
  onOpenClassSectionDialog,
  onOpenSubjectDialog,
}: SubjectAssignmentDialogProps) {
  const [isPending, setIsPending] = useState(false);
  const [classSectionId, setClassSectionId] = useState(
    assignment?.class_section_id ??
      prefill?.classSectionId ??
      classSections[0]?.id ??
      "",
  );
  const [subjectId, setSubjectId] = useState(
    assignment?.subject_id ?? subjects[0]?.id ?? "",
  );
  const [teacherId, setTeacherId] = useState(assignment?.teacher_id ?? "");
  const [slots, setSlots] = useState<Slot[]>(() =>
    assignment
      ? [
          {
            dayOfWeek: assignment.day_of_week,
            startTime: assignment.start_time.slice(0, 5),
            endTime: assignment.end_time.slice(0, 5),
            subjectType: assignment.subject_type ?? "lecture",
            room: assignment.room ?? "",
          },
        ]
      : [
          {
            dayOfWeek: prefill?.dayOfWeek ?? "MON",
            startTime: prefill?.startTime ?? "08:00",
            endTime: prefill?.endTime ?? "09:00",
            subjectType: "lecture",
            room: "",
          },
        ],
  );
  const isEdit = !!assignment;

  const updateSlot = (index: number, field: keyof Slot, value: string) => {
    setSlots((previous) =>
      previous.map((slot, slotIndex) =>
        slotIndex === index ? { ...slot, [field]: value } : slot,
      ),
    );
  };

  const addSlot = () => {
    setSlots((previous) => [
      ...previous,
      { dayOfWeek: "TUE", startTime: "08:00", endTime: "09:00", subjectType: "lecture", room: "" },
    ]);
  };

  const removeSlot = (index: number) => {
    if (slots.length <= 1) return;
    setSlots((previous) => previous.filter((_, i) => i !== index));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!classSectionId) {
      toast.error("Select a class section first");
      return;
    }
    if (!subjectId) {
      toast.error("Select a subject");
      return;
    }
    for (const slot of slots) {
      if (slot.endTime <= slot.startTime) {
        toast.error("End time must be after start time", {
          description: `Fix the ${slot.dayOfWeek} slot.`,
        });
        return;
      }
    }

    setIsPending(true);
    try {
      if (isEdit && assignment) {
        const [slot] = slots;
        const result = await updateSubjectAssignmentAction({
            id: assignment.id,
            classSectionId,
            subjectId,
            teacherId: teacherId || "",
            dayOfWeek: slot.dayOfWeek,
            startTime: slot.startTime,
            endTime: slot.endTime,
            subjectType: slot.subjectType,
            room: slot.room.trim() || undefined,
          });

        if (!result.success) {
          toast.error("Could not update the assignment", {
            description: result.message,
          });
          return;
        }

        toast.success("Schedule slot updated");
      } else {
        const result = await createSubjectAssignmentAction({
            classSectionId,
            subjectId,
            teacherId: teacherId || "",
            academicYear: defaultAcademicYear,
            slots: slots.map((slot) => ({
              dayOfWeek: slot.dayOfWeek,
              startTime: slot.startTime,
              endTime: slot.endTime,
              subjectType: slot.subjectType,
              room: slot.room.trim() || undefined,
            })),
          });

        if (!result.success) {
          toast.error("Could not assign the subject", {
            description: result.message,
          });
          return;
        }

        toast.success("Subject assigned to the class", {
          description: `${slots.length} weekly meeting ${
            slots.length === 1 ? "slot" : "slots"
          } published.`,
        });
      }

      onSuccess();
      onOpenChange(false);
    } finally {
      setIsPending(false);
    }
  };

  const selectedSection = classSections.find(
    (section) => section.id === classSectionId,
  );
  const selectedSubject = subjects.find((subject) => subject.id === subjectId);
  const selectedTeacher = faculty.find((person) => person.id === teacherId);

  const missingSections = classSections.length === 0;
  const missingSubjects = subjects.length === 0;
  const blocked = missingSections || missingSubjects;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <ScheduleDialogContent className="sm:max-w-180">
        <ScheduleDialogHeader
          icon={CalendarClock}
          eyebrow={isEdit ? "Slot Revision" : "Registrar Form 3"}
          title={isEdit ? "Amend Class Subject Slot" : "Assign Subject to a Class"}
          description={
            isEdit
              ? "This edits one weekly meeting slot. The other meeting days for the same subject stay on the timetable."
              : "Pick the class, the subject, the teacher, and every weekly meeting slot. Each slot becomes one timetable row."
          }
          meta={`AY ${defaultAcademicYear}`}
        />

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <ScheduleDialogBody className="space-y-6">
            <PrerequisiteNotice
              items={[
                ...(missingSections
                  ? ["No class sections exist — create one first."]
                  : []),
                ...(missingSubjects
                  ? ["The subject catalog is empty — register a subject first."]
                  : []),
              ]}
            />

            <FormSection
              index="1"
              title="Class & Subject"
              action={
                !isEdit ? (
                  <div className="flex flex-wrap gap-3">
                    {onOpenClassSectionDialog ? (
                      <Button
                        type="button"
                        variant="link"
                        size="link"
                        onClick={onOpenClassSectionDialog}
                        className="h-auto"
                      >
                        + New Class
                      </Button>
                    ) : null}
                    {onOpenSubjectDialog ? (
                      <Button
                        type="button"
                        variant="link"
                        size="link"
                        onClick={onOpenSubjectDialog}
                        className="h-auto"
                      >
                        + New Subject
                      </Button>
                    ) : null}
                  </div>
                ) : null
              }
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Class Section" htmlFor="assignment-section">
                  <Combobox
                    id="assignment-section"
                    value={classSectionId}
                    onValueChange={setClassSectionId}
                    placeholder="— Select Class Section —"
                    searchPlaceholder="Search class sections…"
                    options={[
                      { value: "", label: "— Select Class Section —" },
                      ...classSections.map((section) => ({
                        value: section.id,
                        label: section.label,
                      })),
                    ]}
                  />
                </Field>

                <Field label="Subject" htmlFor="assignment-subject">
                  <Combobox
                    id="assignment-subject"
                    value={subjectId}
                    onValueChange={setSubjectId}
                    placeholder="— Select Catalog Subject —"
                    searchPlaceholder="Search subjects…"
                    options={[
                      { value: "", label: "— Select Catalog Subject —" },
                      ...subjects.map((subject) => ({
                        value: subject.id,
                        label: `${subject.code} — ${subject.name}`,
                        hint: `${formatUnits(subject.units)} units`,
                      })),
                    ]}
                  />
                </Field>
              </div>
            </FormSection>

            <Separator />

            <FormSection index="2" title="Teacher">
              <div className="min-w-0 space-y-1">
                <Field
                  label="Teacher"
                  htmlFor="assignment-teacher"
                  optional
                  hint="Leave unassigned until the load is finalised."
                >
                  <Combobox
                    id="assignment-teacher"
                    value={teacherId}
                    onValueChange={setTeacherId}
                    placeholder="— To Be Assigned —"
                    searchPlaceholder="Search faculty…"
                    options={[
                      { value: "", label: "— To Be Assigned —" },
                      ...faculty.map((person) => ({
                        value: person.id,
                        label: `${person.first_name} ${person.last_name}`,
                        hint: person.employee_id
                          ? `EMP #${person.employee_id}`
                          : undefined,
                      })),
                    ]}
                  />
                </Field>
              </div>
            </FormSection>

            <Separator />

            <FormSection
              index="3"
              title="Weekly Meeting Slots"
              hint={
                isEdit
                  ? "Only this one slot is being revised."
                  : "Add one slot per day the subject meets this class."
              }
              action={
                !isEdit ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={addSlot}
                  >
                    + Add Slot
                  </Button>
                ) : null
              }
            >
              <div className="space-y-2">
                {slots.map((slot, index) => (
                  <div
                    key={index}
                    className="space-y-2 border-2 border-foreground/40 bg-card p-2.5"
                  >
                    <div className="grid min-w-0 gap-2 sm:grid-cols-3">
                      <div className="min-w-0 space-y-1">
                        <span className={fieldLabel}>Day</span>
                        <Combobox
                          size="sm"
                          value={slot.dayOfWeek}
                          onValueChange={(next) =>
                            updateSlot(index, "dayOfWeek", next)
                          }
                          aria-label={`Meeting day ${index + 1}`}
                          searchPlaceholder="Search days…"
                          options={DAYS.map((day) => ({
                            value: day.value,
                            label: day.label,
                          }))}
                        />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <span className={fieldLabel}>From</span>
                        <Combobox
                          size="sm"
                          value={slot.startTime}
                          onValueChange={(next) =>
                            updateSlot(index, "startTime", next)
                          }
                          aria-label={`Start time ${index + 1}`}
                          searchPlaceholder="Search times…"
                          options={TIME_OPTIONS.map((time) => ({
                            value: time,
                            label: formatTime(time),
                          }))}
                        />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <span className={fieldLabel}>To</span>
                        <Combobox
                          size="sm"
                          value={slot.endTime}
                          onValueChange={(next) =>
                            updateSlot(index, "endTime", next)
                          }
                          aria-label={`End time ${index + 1}`}
                          searchPlaceholder="Search times…"
                          options={TIME_OPTIONS.map((time) => ({
                            value: time,
                            label: formatTime(time),
                          }))}
                        />
                      </div>
                    </div>

                    <div className="grid min-w-0 gap-2 sm:grid-cols-2">
                      <div className="min-w-0 space-y-1">
                        <span className={fieldLabel}>Type</span>
                        <Combobox
                          size="sm"
                          value={slot.subjectType}
                          onValueChange={(next) =>
                            updateSlot(index, "subjectType", next)
                          }
                          aria-label={`Subject type ${index + 1}`}
                          searchPlaceholder="Search types…"
                          options={SUBJECT_TYPES.map((type) => ({
                            value: type.value,
                            label: type.label,
                          }))}
                        />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <span className={fieldLabel}>Room</span>
                        <Input
                          value={slot.room}
                          onChange={(event) =>
                            updateSlot(index, "room", event.target.value)
                          }
                          placeholder="e.g. CAD Lab 204"
                          aria-label={`Room ${index + 1}`}
                        />
                      </div>
                    </div>

                    <div className="flex justify-end">
                      {!isEdit && slots.length > 1 ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => removeSlot(index)}
                          className="shrink-0 text-destructive hover:bg-destructive/10"
                          title="Remove this slot"
                          aria-label={`Remove slot ${index + 1}`}
                        >
                          ×
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </FormSection>

            <DialogDocket
              rows={[
                {
                  label: "Class",
                  value: selectedSection?.label ?? "Not selected",
                },
                {
                  label: "Subject",
                  value: selectedSubject
                    ? `${selectedSubject.code} — ${selectedSubject.name}`
                    : "Not selected",
                },
                {
                  label: "Teacher",
                  value: selectedTeacher
                    ? `${selectedTeacher.first_name} ${selectedTeacher.last_name}`
                    : "To be assigned",
                },
              ]}
              footer={slots
                .map(
                  (slot) =>
                    `${slot.dayOfWeek} ${formatTime(slot.startTime)}–${formatTime(
                      slot.endTime,
                    )} · ${slot.subjectType === "laboratory" ? "LAB" : "LEC"}${
                      slot.room ? ` · ${slot.room}` : ""
                    }`,
                )
                .join(" • ")}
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
            <Button type="submit" disabled={isPending || blocked}>
              {isPending
                ? "Saving…"
                : isEdit
                  ? "Save Slot"
                  : `Publish ${slots.length} Slot${slots.length === 1 ? "" : "s"}`}
            </Button>
          </ScheduleDialogFooter>
        </form>
      </ScheduleDialogContent>
    </Dialog>
  );
}
