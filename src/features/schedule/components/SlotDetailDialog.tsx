"use client";

import { AlertTriangle, CalendarClock, Clock, MapPin, Pencil, Trash2, User, Users } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { formatUnits, subjectTypeShort, type ClassSchedule } from "../types";
import { formatCohortCode } from "../utils/schedule-view";
import {
  DialogDocket,
  ScheduleDialogBody,
  ScheduleDialogContent,
  ScheduleDialogFooter,
  ScheduleDialogHeader,
} from "./DialogFrame";

interface SlotDetailDialogProps {
  schedule: ClassSchedule | null;
  conflicts: ClassSchedule[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isAdmin: boolean;
  onEdit: (schedule: ClassSchedule) => void;
  onDelete: (schedule: ClassSchedule) => void;
}

const DAY_NAMES: Record<string, string> = {
  MON: "Monday",
  TUE: "Tuesday",
  WED: "Wednesday",
  THU: "Thursday",
  FRI: "Friday",
  SAT: "Saturday",
};

function exceptionBadgeLabel(schedule: ClassSchedule): string {
  if (schedule.exceptionType === "added") return "ADDED";
  if (schedule.isRetake || schedule.exceptionType === "sit_in") return "SIT-IN";
  return subjectTypeShort(schedule.subject_type);
}

function cohortText(schedule: ClassSchedule): string {
  return formatCohortCode({
    courseCode: schedule.courses?.code,
    majorCode: schedule.majors?.code,
    yearLevel: schedule.year_level,
    section: schedule.section,
  });
}

export default function SlotDetailDialog({
  schedule,
  conflicts,
  open,
  onOpenChange,
  isAdmin,
  onEdit,
  onDelete,
}: SlotDetailDialogProps) {
  if (!schedule) return null;

  const subjectCode = schedule.subjects?.code ?? "SUBJ";
  const subjectName = schedule.subjects?.name ?? "Untitled Subject";
  const units = formatUnits(schedule.subjects?.units ?? 0);
  const teacher = schedule.personnel
    ? `${schedule.personnel.first_name} ${schedule.personnel.last_name}`
    : "To be assigned";
  const room = schedule.room?.trim() || "Room TBD";
  const dayLabel = DAY_NAMES[schedule.day_of_week] ?? schedule.day_of_week;
  const timeRange = `${schedule.start_time.slice(0, 5)}–${schedule.end_time.slice(0, 5)}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <ScheduleDialogContent className="sm:max-w-140">
        <ScheduleDialogHeader
          icon={CalendarClock}
          eyebrow={`${subjectCode} · ${exceptionBadgeLabel(schedule)} · ${units} Units`}
          title={subjectName}
          description={`${dayLabel} · ${timeRange}`}
          meta={cohortText(schedule)}
        />

        <ScheduleDialogBody className="space-y-4">
          <DialogDocket
            rows={[
              {
                label: "Schedule",
                value: `${dayLabel}, ${timeRange}`,
              },
              {
                label: "Room",
                value: room,
              },
              {
                label: "Instructor",
                value: teacher,
              },
              {
                label: "Cohort",
                value: cohortText(schedule),
              },
            ]}
            footer={
              schedule.exceptionType === "added"
                ? "Attached via student added-subject enrollment."
                : schedule.isRetake
                  ? "Attached via student sit-in enrollment."
                  : `${schedule.subject_type === "laboratory" ? "Laboratory practicum" : "Lecture syllabus"} · AY ${schedule.academic_year}`
            }
          />

          <div className="grid grid-cols-2 gap-2 font-teletype text-2xs sm:grid-cols-3">
            <div className="flex items-center gap-1.5 border border-foreground/30 bg-secondary/20 px-2.5 py-2">
              <Clock className="size-3.5 shrink-0 text-primary" />
              <span className="truncate font-bold">{timeRange}</span>
            </div>
            <div className="flex items-center gap-1.5 border border-foreground/30 bg-secondary/20 px-2.5 py-2">
              <MapPin className="size-3.5 shrink-0 text-primary" />
              <span className="truncate font-bold">{room}</span>
            </div>
            <div className="col-span-2 flex items-center gap-1.5 border border-foreground/30 bg-secondary/20 px-2.5 py-2 sm:col-span-1">
              <User className="size-3.5 shrink-0 text-primary" />
              <span className="truncate font-bold">{teacher}</span>
            </div>
          </div>

          {conflicts.length > 0 ? (
            <div className="space-y-2 border-2 border-destructive bg-destructive/10 p-3">
              <div className="flex items-center gap-1.5 font-teletype text-2xs font-bold tracking-wider text-destructive uppercase">
                <AlertTriangle className="size-3.5 shrink-0" />
                <span>
                  {conflicts.length} Overlapping{" "}
                  {conflicts.length === 1 ? "Slot" : "Slots"} Detected
                </span>
              </div>
              <ul className="space-y-2">
                {conflicts.map((conflict) => {
                  const cTeacher = conflict.personnel
                    ? `${conflict.personnel.first_name} ${conflict.personnel.last_name}`
                    : "Unassigned";
                  return (
                    <li
                      key={conflict.id}
                      className="flex flex-wrap items-center justify-between gap-2 border border-destructive/40 bg-card p-2 font-teletype text-2xs"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-foreground">
                            {conflict.subjects?.code ?? "SUBJ"}
                          </span>
                          <Badge variant="outline" size="sm">
                            {exceptionBadgeLabel(conflict)}
                          </Badge>
                          <span className="text-muted-foreground">
                            {conflict.start_time.slice(0, 5)}–
                            {conflict.end_time.slice(0, 5)}
                          </span>
                        </div>
                        <p className="truncate font-press-serif text-xs italic text-muted-foreground">
                          {conflict.subjects?.name ?? "Untitled Subject"} ·{" "}
                          {conflict.room ?? "Room TBD"} · {cTeacher}
                        </p>
                      </div>

                      {isAdmin ? (
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={() => {
                              onOpenChange(false);
                              onEdit(conflict);
                            }}
                          >
                            Edit
                          </Button>
                          <Button
                            type="button"
                            variant="destructive"
                            size="xs"
                            onClick={() => {
                              onOpenChange(false);
                              onDelete(conflict);
                            }}
                          >
                            Remove
                          </Button>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </ScheduleDialogBody>

        <ScheduleDialogFooter>
          {isAdmin ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="default"
                onClick={() => {
                  onOpenChange(false);
                  onEdit(schedule);
                }}
              >
                <Pencil className="size-3.5" />
                Edit Slot
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={() => {
                  onOpenChange(false);
                  onDelete(schedule);
                }}
              >
                <Trash2 className="size-3.5" />
                Remove Slot
              </Button>
            </div>
          ) : (
            <span className="flex items-center gap-1.5 font-teletype text-2xs text-muted-foreground uppercase">
              <Users className="size-3.5 text-primary" />
              {cohortText(schedule)}
            </span>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
        </ScheduleDialogFooter>
      </ScheduleDialogContent>
    </Dialog>
  );
}
