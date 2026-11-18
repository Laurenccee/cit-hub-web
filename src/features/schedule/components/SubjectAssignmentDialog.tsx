"use client";

import { useState } from "react";
import { toast } from "sonner";
import { CalendarClock } from "lucide-react";

import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import type {
  ClassSectionOption,
  ClassSchedule,
  FacultyOption,
  Subject,
} from "../types";
import { DAYS_OF_WEEK } from "../types";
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
}

interface SubjectAssignmentDialogProps {
  assignment?: ClassSchedule | null;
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
    assignment?.class_section_id ?? classSections[0]?.id ?? "",
  );
  const [subjectId, setSubjectId] = useState(
    assignment?.subject_id ?? subjects[0]?.id ?? "",
  );
  const [teacherId, setTeacherId] = useState(assignment?.teacher_id ?? "");
  const [room, setRoom] = useState(assignment?.room ?? "");
  const [slots, setSlots] = useState<Slot[]>(() =>
    assignment
      ? [
          {
            dayOfWeek: assignment.day_of_week,
            startTime: assignment.start_time.slice(0, 5),
            endTime: assignment.end_time.slice(0, 5),
          },
        ]
      : [{ dayOfWeek: "MON", startTime: "08:00", endTime: "09:00" }],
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
      { dayOfWeek: "TUE", startTime: "08:00", endTime: "09:00" },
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
          room: room.trim() || undefined,
          dayOfWeek: slot.dayOfWeek,
          startTime: slot.startTime,
          endTime: slot.endTime,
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
          room: room.trim() || undefined,
          academicYear: defaultAcademicYear,
          slots: slots.map((slot) => ({
            dayOfWeek: slot.dayOfWeek,
            startTime: slot.startTime,
            endTime: slot.endTime,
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
                      <button
                        type="button"
                        onClick={onOpenClassSectionDialog}
                        className="font-teletype text-2xs font-bold uppercase tracking-widest text-primary underline"
                      >
                        + New Class
                      </button>
                    ) : null}
                    {onOpenSubjectDialog ? (
                      <button
                        type="button"
                        onClick={onOpenSubjectDialog}
                        className="font-teletype text-2xs font-bold uppercase tracking-widest text-primary underline"
                      >
                        + New Subject
                      </button>
                    ) : null}
                  </div>
                ) : null
              }
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Class Section" htmlFor="assignment-section">
                  <Select
                    id="assignment-section"
                    value={classSectionId}
                    onChange={(event) => setClassSectionId(event.target.value)}
                    required
                  >
                    <option value="">— Select Class Section —</option>
                    {classSections.map((section) => (
                      <option key={section.id} value={section.id}>
                        {section.label}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label="Subject" htmlFor="assignment-subject">
                  <Select
                    id="assignment-subject"
                    value={subjectId}
                    onChange={(event) => setSubjectId(event.target.value)}
                    required
                  >
                    <option value="">— Select Catalog Subject —</option>
                    {subjects.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {subject.code} — {subject.name} ({subject.units} units)
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
            </FormSection>

            <Separator />

            <FormSection index="2" title="Teacher & Room">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  label="Teacher"
                  htmlFor="assignment-teacher"
                  optional
                  hint="Leave unassigned until the load is finalised."
                >
                  <Select
                    id="assignment-teacher"
                    value={teacherId}
                    onChange={(event) => setTeacherId(event.target.value)}
                  >
                    <option value="">— To Be Assigned —</option>
                    {faculty.map((person) => (
                      <option key={person.id} value={person.id}>
                        {person.first_name} {person.last_name}
                        {person.employee_id
                          ? ` (EMP #${person.employee_id})`
                          : ""}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field
                  label="Room / Laboratory"
                  htmlFor="assignment-room"
                  optional
                >
                  <Input
                    id="assignment-room"
                    value={room}
                    onChange={(event) => setRoom(event.target.value)}
                    placeholder="e.g. CAD Lab 204"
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
                    <div className="flex items-center gap-2">
                      <span className="flex size-6 shrink-0 items-center justify-center border-2 border-foreground bg-secondary font-teletype text-2xs font-bold text-primary">
                        {index + 1}
                      </span>
                      <Select
                        size="sm"
                        value={slot.dayOfWeek}
                        onChange={(event) =>
                          updateSlot(index, "dayOfWeek", event.target.value)
                        }
                        aria-label={`Meeting day ${index + 1}`}
                        className="flex-1"
                      >
                        {DAYS.map((day) => (
                          <option key={day.value} value={day.value}>
                            {day.label}
                          </option>
                        ))}
                      </Select>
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

                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <span className={fieldLabel}>From</span>
                        <Select
                          size="sm"
                          value={slot.startTime}
                          onChange={(event) =>
                            updateSlot(index, "startTime", event.target.value)
                          }
                          aria-label={`Start time ${index + 1}`}
                          className="w-full"
                        >
                          {TIME_OPTIONS.map((time) => (
                            <option key={time} value={time}>
                              {formatTime(time)}
                            </option>
                          ))}
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <span className={fieldLabel}>To</span>
                        <Select
                          size="sm"
                          value={slot.endTime}
                          onChange={(event) =>
                            updateSlot(index, "endTime", event.target.value)
                          }
                          aria-label={`End time ${index + 1}`}
                          className="w-full"
                        >
                          {TIME_OPTIONS.map((time) => (
                            <option key={time} value={time}>
                              {formatTime(time)}
                            </option>
                          ))}
                        </Select>
                      </div>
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
                { label: "Room", value: room.trim() || "Not set" },
              ]}
              footer={slots
                .map(
                  (slot) =>
                    `${slot.dayOfWeek} ${formatTime(slot.startTime)}–${formatTime(
                      slot.endTime,
                    )}`,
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
