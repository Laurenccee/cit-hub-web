import type {
  ClassSchedule,
  ClassSection,
  StudentSubjectEnrollment,
  Subject,
} from "../types";

export interface AssignmentPrefill {
  classSectionId?: string;
  dayOfWeek?: string;
  startTime?: string;
  endTime?: string;
}

export type ScheduleDialogEntry =
  | { kind: "subject"; subject: Subject | null }
  | { kind: "section"; section: ClassSection | null }
  | {
      kind: "assignment";
      assignment: ClassSchedule | null;
      prefill?: AssignmentPrefill;
    }
  | { kind: "enrollment"; enrollment: StudentSubjectEnrollment | null }
  | { kind: "roster" }
  | {
      kind: "slotDetail";
      schedule: ClassSchedule;
      conflicts: ClassSchedule[];
    };

export type ScheduleDialogState = ScheduleDialogEntry | null;

export type ScheduleDialogAction =
  | { type: "open"; dialog: ScheduleDialogEntry }
  | { type: "close"; kind: ScheduleDialogEntry["kind"] };

export function scheduleDialogReducer(
  state: ScheduleDialogState,
  action: ScheduleDialogAction,
): ScheduleDialogState {
  if (action.type === "open") return action.dialog;
  return state?.kind === action.kind ? null : state;
}
