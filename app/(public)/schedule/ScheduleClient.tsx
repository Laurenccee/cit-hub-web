"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  BookOpen,
  Building,
  CalendarDays,
  Clock,
  GraduationCap,
  Printer,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CardEmptyState } from "@/components/shared/CardEmptyState";
import Combobox from "@/components/shared/forms/Combobox";

import type {
  ClassSchedule,
  ClassSection,
  CourseOption,
  FacultyOption,
  MajorOption,
  StudentOption,
  StudentSubjectEnrollment,
  Subject,
} from "@/features/schedule/types";
import {
  formatUnits,
  subjectTypeShort,
} from "@/features/schedule/types";
import {
  deleteClassSectionAction,
  deleteSubjectAssignmentAction,
} from "@/features/schedule/action";
import ScheduleMatrix from "@/features/schedule/components/ScheduleMatrix";
import SubjectDialog from "@/features/schedule/components/SubjectDialog";
import ClassSectionDialog from "@/features/schedule/components/ClassSectionDialog";
import SubjectAssignmentDialog from "@/features/schedule/components/SubjectAssignmentDialog";
import StudentEnrollmentDialog from "@/features/schedule/components/StudentEnrollmentDialog";
import EnrollmentRosterDialog from "@/features/schedule/components/EnrollmentRosterDialog";
import RegistrarDeskCard from "@/features/schedule/components/RegistrarDeskCard";
import type { ScheduleUserInfo } from "./page";

type DayFilter = "ALL" | "MON" | "TUE" | "WED" | "THU" | "FRI" | "SAT";

/**
 * Who the register is being read for. `personal` is the signed-in reader's own
 * timetable; `students` and `faculty` are the public class/faculty registers.
 */
type ViewScope = "personal" | "students" | "faculty";

const DAY_COLUMNS: Array<{ value: string; label: string }> = [
  { value: "MON", label: "MONDAY" },
  { value: "TUE", label: "TUESDAY" },
  { value: "WED", label: "WEDNESDAY" },
  { value: "THU", label: "THURSDAY" },
  { value: "FRI", label: "FRIDAY" },
  { value: "SAT", label: "SATURDAY" },
];

const DAY_FILTERS: Array<{ value: DayFilter; label: string }> = [
  { value: "ALL", label: "WEEK" },
  { value: "MON", label: "MON" },
  { value: "TUE", label: "TUE" },
  { value: "WED", label: "WED" },
  { value: "THU", label: "THU" },
  { value: "FRI", label: "FRI" },
  { value: "SAT", label: "SAT" },
];

const ROLE_LABEL: Record<ScheduleUserInfo["role"], string> = {
  student: "Matriculant Dossier",
  faculty: "Faculty Dossier",
  admin: "Registrar Directorate",
  guest: "Public Reading Room",
};

function formatSection(section: ClassSection): string {
  const course = section.courses?.code ?? "CLASS";
  const major = section.majors?.code ? ` ${section.majors.code}` : "";
  return `${course}${major} — ${section.year_level} Sec ${section.section}`;
}

interface ScheduleClientProps {
  userInfo: ScheduleUserInfo;
  isAdmin: boolean;
  academicYear: string;
  timeSlots: string[];
  subjects: Subject[];
  courses: CourseOption[];
  majors: MajorOption[];
  faculty: FacultyOption[];
  students: StudentOption[];
  classSections: ClassSection[];
  allSchedules: ClassSchedule[];
  personalSchedules: ClassSchedule[];
  enrollments: StudentSubjectEnrollment[];
  defaultSectionId: string | null;
}

export default function ScheduleClient({
  userInfo,
  isAdmin,
  academicYear,
  timeSlots,
  subjects,
  courses,
  majors,
  faculty,
  students,
  classSections,
  allSchedules,
  personalSchedules,
  enrollments,
  defaultSectionId,
}: ScheduleClientProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  const isFaculty = userInfo.role === "faculty";
  const isGuest = userInfo.role === "guest";
  const isAuthenticated = !isGuest;
  /** Authenticated readers (students, faculty, admin) land on their own timetable first. */
  const defaultScope: ViewScope = isAuthenticated ? "personal" : "students";

  const [viewScope, setViewScope] = useState<ViewScope>(defaultScope);
  const [selectedDay, setSelectedDay] = useState<DayFilter>("ALL");
  const [selectedFacultyId, setSelectedFacultyId] = useState("");

  const defaultSection = useMemo(
    () => classSections.find((s) => s.id === defaultSectionId) ?? null,
    [classSections, defaultSectionId],
  );

  /* ── Student scope filters ─────────────────────────────────────── */
  const [studentCourseId, setStudentCourseId] = useState(
    () => defaultSection?.course_id ?? "",
  );
  const [studentMajorId, setStudentMajorId] = useState(
    () => defaultSection?.major_id ?? "",
  );
  const [studentYearLevel, setStudentYearLevel] = useState(
    () => defaultSection?.year_level ?? "",
  );
  const [studentSection, setStudentSection] = useState(
    () => defaultSection?.section ?? "",
  );

  const effectiveScope: ViewScope = viewScope;

  const [subjectDialogOpen, setSubjectDialogOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [sectionDialogOpen, setSectionDialogOpen] = useState(false);
  const [editingSection, setEditingSection] = useState<ClassSection | null>(
    null,
  );
  const [assignmentDialogOpen, setAssignmentDialogOpen] = useState(false);
  const [editingAssignment, setEditingAssignment] =
    useState<ClassSchedule | null>(null);
  const [enrollmentDialogOpen, setEnrollmentDialogOpen] = useState(false);
  const [editingEnrollment, setEditingEnrollment] =
    useState<StudentSubjectEnrollment | null>(null);
  const [rosterDialogOpen, setRosterDialogOpen] = useState(false);

  const studentCourseOptions = useMemo(() => {
    const seen = new Set<string>();
    const options: Array<{ value: string; label: string }> = [];
    for (const section of classSections) {
      if (section.course_id && !seen.has(section.course_id)) {
        seen.add(section.course_id);
        const course = courses.find((c) => c.id === section.course_id);
        options.push({
          value: section.course_id,
          label: course?.code ?? section.course_id,
        });
      }
    }
    return options;
  }, [classSections, courses]);

  const studentMajorOptions = useMemo(() => {
    const seen = new Set<string>();
    const options: Array<{ value: string; label: string }> = [];
    for (const section of classSections) {
      if (studentCourseId && section.course_id !== studentCourseId) continue;
      if (section.major_id && !seen.has(section.major_id)) {
        seen.add(section.major_id);
        const major = majors.find((m) => m.id === section.major_id);
        options.push({
          value: section.major_id,
          label: major?.code ?? section.major_id,
        });
      }
    }
    return options;
  }, [classSections, majors, studentCourseId]);

  const hasMajorsForCourse = studentMajorOptions.length > 0;

  /** Only treat the cohort filter as active when required cohort fields are set. */
  const cohortFilterActive = Boolean(
    studentCourseId &&
      (!hasMajorsForCourse || studentMajorId) &&
      studentYearLevel &&
      studentSection,
  );

  const matchingSections = useMemo(() => {
    if (effectiveScope !== "students" || !cohortFilterActive) return [];
    return classSections.filter(
      (section) =>
        (studentCourseId ? section.course_id === studentCourseId : true) &&
        (studentMajorId
          ? section.major_id === studentMajorId
          : hasMajorsForCourse
            ? true
            : !section.major_id) &&
        (studentYearLevel
          ? section.year_level === studentYearLevel
          : true) &&
        (studentSection ? section.section === studentSection : true),
    );
  }, [
    classSections,
    effectiveScope,
    cohortFilterActive,
    hasMajorsForCourse,
    studentCourseId,
    studentMajorId,
    studentYearLevel,
    studentSection,
  ]);

  /** Only a single resolved cohort can be labelled; several stay unlabelled. */
  const selectedSection =
    matchingSections.length === 1 ? matchingSections[0] : null;

  const studentYearOptions = useMemo(() => {
    const seen = new Set<string>();
    const options: Array<{ value: string; label: string }> = [];
    for (const section of classSections) {
      if (section.year_level && !seen.has(section.year_level)) {
        seen.add(section.year_level);
        options.push({ value: section.year_level, label: section.year_level });
      }
    }
    return options;
  }, [classSections]);

  const studentSectionOptions = useMemo(() => {
    const seen = new Set<string>();
    const options: Array<{ value: string; label: string }> = [];
    for (const section of classSections) {
      if (section.section && !seen.has(section.section)) {
        seen.add(section.section);
        options.push({ value: section.section, label: `Sec ${section.section}` });
      }
    }
    return options;
  }, [classSections]);

  const displayedSchedules = useMemo<ClassSchedule[]>(() => {
    let base: ClassSchedule[];

    if (effectiveScope === "personal") {
      base = personalSchedules;
    } else if (effectiveScope === "faculty") {
      // Another person's load only opens once a faculty member is chosen.
      base = selectedFacultyId
        ? allSchedules.filter((row) => row.teacher_id === selectedFacultyId)
        : [];
    } else {
      // effectiveScope === "students" — a class register only opens for a
      // complete cohort, so partial picks never merge several sections.
      base = cohortFilterActive
        ? allSchedules.filter(
            (row) =>
              row.course_id === studentCourseId &&
              (studentMajorId
                ? row.major_id === studentMajorId
                : hasMajorsForCourse
                  ? true
                  : !row.major_id) &&
              row.year_level === studentYearLevel &&
              row.section === studentSection,
          )
        : [];
    }

    return base;
  }, [
    effectiveScope,
    cohortFilterActive,
    hasMajorsForCourse,
    personalSchedules,
    allSchedules,
    selectedFacultyId,
    studentCourseId,
    studentMajorId,
    studentYearLevel,
    studentSection,
  ]);

  /** Browsing scopes stay empty until the reader actually picks a filter. */
  const awaitingCohort =
    effectiveScope === "students" && !cohortFilterActive;
  const awaitingFaculty =
    effectiveScope === "faculty" && !selectedFacultyId;
  /** Signed-in readers with nothing attached to their own record. */
  const awaitingPersonal =
    effectiveScope === "personal" && isAuthenticated && personalSchedules.length === 0;

  const lockedNotice = awaitingCohort
    ? "Choose course, major, year level, and section to open a class schedule."
    : awaitingFaculty
      ? "Choose a faculty member to open their instructional load."
      : awaitingPersonal
        ? isFaculty || isAdmin
          ? "No instructional load is recorded for you this term. Use the view selector above to browse student or faculty registers."
          : "No class schedule is attached to your record yet. Use the view selector above to browse class timetables."
        : null;

  const hasActiveFilters =
    viewScope !== defaultScope ||
    Boolean(selectedFacultyId) ||
    Boolean(
      defaultSection
        ? studentCourseId !== (defaultSection.course_id ?? "") ||
          studentMajorId !== (defaultSection.major_id ?? "") ||
          studentYearLevel !== (defaultSection.year_level ?? "") ||
          studentSection !== (defaultSection.section ?? "")
        : studentCourseId || studentMajorId || studentYearLevel || studentSection,
    );

  /** Clear every filter and return the reader to their default schedule. */
  const clearFilters = () => {
    if (defaultSection) {
      setStudentCourseId(defaultSection.course_id ?? "");
      setStudentMajorId(defaultSection.major_id ?? "");
      setStudentYearLevel(defaultSection.year_level ?? "");
      setStudentSection(defaultSection.section ?? "");
    } else {
      setStudentCourseId("");
      setStudentMajorId("");
      setStudentYearLevel("");
      setStudentSection("");
    }
    setSelectedFacultyId("");
    setViewScope(defaultScope);
  };

  const displayedDays =
    selectedDay === "ALL"
      ? DAY_COLUMNS
      : DAY_COLUMNS.filter((day) => day.value === selectedDay);

  const subjectRows = useMemo(() => {
    const map = new Map<
      string,
      { subject: Subject | null; slots: ClassSchedule[] }
    >();

    for (const row of displayedSchedules) {
      const entry = map.get(row.subject_id) ?? {
        subject: row.subjects ?? null,
        slots: [],
      };
      entry.slots.push(row);
      map.set(row.subject_id, entry);
    }

    return [...map.values()].sort((a, b) =>
      (a.subject?.code ?? "").localeCompare(b.subject?.code ?? ""),
    );
  }, [displayedSchedules]);

  const totalCredits = useMemo(
    () =>
      subjectRows.reduce(
        (sum, row) => sum + (row.subject?.units ?? 0),
        0,
      ),
    [subjectRows],
  );

  const { lectureHours, labHours, totalWeeklyHours } = useMemo(() => {
    let lecMinutes = 0;
    let labMinutes = 0;
    for (const slot of displayedSchedules) {
      const [sh, sm] = slot.start_time.split(":").map(Number);
      const [eh, em] = slot.end_time.split(":").map(Number);
      const duration = (eh * 60 + em) - (sh * 60 + sm);
      if (slot.subject_type === "laboratory") {
        labMinutes += duration;
      } else {
        lecMinutes += duration;
      }
    }
    return {
      lectureHours: Number((lecMinutes / 60).toFixed(1)),
      labHours: Number((labMinutes / 60).toFixed(1)),
      totalWeeklyHours: Number(((lecMinutes + labMinutes) / 60).toFixed(1)),
    };
  }, [displayedSchedules]);

  const facultyClassCount = useMemo(() => {
    const set = new Set<string>();
    for (const slot of displayedSchedules) {
      set.add(slot.class_section_id);
    }
    return set.size;
  }, [displayedSchedules]);

  const scheduledDays = useMemo(
    () => new Set(displayedSchedules.map((s) => s.day_of_week)),
    [displayedSchedules],
  );

  const todayDayName = useMemo<DayFilter | null>(() => {
    const dayMap: Record<number, DayFilter> = {
      1: "MON",
      2: "TUE",
      3: "WED",
      4: "THU",
      5: "FRI",
      6: "SAT",
    };
    return dayMap[new Date().getDay()] ?? null;
  }, []);

  const totalStudents = useMemo(
    () =>
      classSections.reduce(
        (sum, section) => sum + (section.student_count ?? 0),
        0,
      ),
    [classSections],
  );

  const handleRefresh = () => {
    startTransition(() => router.refresh());
  };

  const handlePrint = () => {
    if (typeof window !== "undefined") window.print();
  };

  const handleDeleteAssignment = async (row: ClassSchedule) => {
    const label = `${row.subjects?.code ?? "this subject"} · ${row.day_of_week} ${row.start_time.slice(0, 5)}`;
    if (!confirm(`Remove the ${label} slot?`)) return;

    const result = await deleteSubjectAssignmentAction(row.id);
    if (!result.success) {
      toast.error("Could not remove the slot", { description: result.message });
      return;
    }
    toast.success("Schedule slot removed");
    handleRefresh();
  };

  const handleDeleteSection = async (section: ClassSection) => {
    if (
      !confirm(
        `Delete ${formatSection(section)}? Its subject assignments will be removed too.`,
      )
    ) {
      return;
    }

    const result = await deleteClassSectionAction(section.id);
    if (!result.success) {
      toast.error("Could not delete the class section", {
        description: result.message,
      });
      return;
    }
    toast.success("Class section deleted");
    handleRefresh();
  };

  const openCreateSubject = () => {
    setEditingSubject(null);
    setSubjectDialogOpen(true);
  };

  const openCreateSection = () => {
    setEditingSection(null);
    setSectionDialogOpen(true);
  };

  const openCreateAssignment = () => {
    setEditingAssignment(null);
    setAssignmentDialogOpen(true);
  };

  const openCreateEnrollment = () => {
    setEditingEnrollment(null);
    setEnrollmentDialogOpen(true);
  };

  const viewLabel =
    effectiveScope === "personal"
      ? isGuest
        ? "Public class register"
        : "Personal timetable"
      : effectiveScope === "students"
        ? selectedSection
          ? formatSection(selectedSection)
          : awaitingCohort
            ? "Choose a cohort"
            : "Student schedules"
        : selectedFacultyId
          ? `${faculty.find((f) => f.id === selectedFacultyId)?.first_name ?? ""} ${faculty.find((f) => f.id === selectedFacultyId)?.last_name ?? ""}`.trim() ||
            "Instructional faculty load"
          : "Choose a faculty member";

  const showCohortFilters = effectiveScope === "students";

  const scopeOptions: Array<{ value: ViewScope; label: string }> = isAuthenticated
    ? [
        { value: "personal", label: "My Schedule" },
        { value: "students", label: "Student Schedules" },
        { value: "faculty", label: "Faculty Schedules" },
      ]
    : [
        { value: "students", label: "Student Schedules" },
        { value: "faculty", label: "Faculty Schedules" },
      ];

  const sectionOptions = classSections.map((section) => ({
    id: section.id,
    label: formatSection(section),
    course_id: section.course_id,
    major_id: section.major_id,
    year_level: section.year_level,
    section: section.section,
    academic_year: section.academic_year,
  }));

  return (
    <div className="space-y-6 font-press-serif">
      {/* ── PRINT-ONLY OFFICIAL HEADING ───────────────────────────────── */}
      <div className="hidden print:block border-b-2 border-black pb-3 text-center font-press-serif">
        <h1 className="font-grotesque text-2xl font-bold uppercase tracking-wider text-black">
          Aklan State University — College of Industrial Technology
        </h1>
        <p className="font-press-serif text-sm italic text-black/80">
          Official Weekly Class Timetable • Academic Year {academicYear}
        </p>
        <div className="mt-2 flex justify-between font-teletype text-xs text-black border-t border-black/40 pt-1 uppercase">
          <span>Schedule Dossier: {userInfo.name} ({userInfo.identifier})</span>
          <span>{viewLabel}</span>
          <span>Printed: {new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
        </div>
      </div>

      {/* ── DOSSIER + CONTROLS ─────────────────────────────────────────── */}
      <section className="border-2 border-foreground bg-card p-3 press-shadow sm:p-4 print:border-black print:press-shadow-none">
        <div className="flex flex-col gap-4 lg:flex-row lg:justify-between">
          <div className="flex-1 space-y-2 border-b border-foreground/30 pb-3 lg:border-r lg:border-b-0 lg:pr-4 lg:pb-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="bg-primary px-2 py-0.5 font-teletype text-[9px] font-bold tracking-wider text-primary-foreground uppercase print:bg-black print:text-white">
                {ROLE_LABEL[userInfo.role]}
              </span>
              <span className="font-teletype text-[9px] font-bold text-muted-foreground uppercase print:text-black">
                Term record · AY {academicYear}
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 pt-1">
              <h2 className="font-grotesque text-xl font-bold tracking-tight text-foreground uppercase sm:text-2xl print:text-black">
                {userInfo.name}
              </h2>
              <span className="border-2 border-foreground bg-secondary px-2 py-0.5 font-teletype text-[9px] font-bold tracking-wider text-primary print:border-black print:text-black">
                {userInfo.identifier}
              </span>
            </div>

            <p className="font-press-serif text-[9px] italic text-muted-foreground sm:text-xs print:text-black/80">
              {userInfo.subtitle}
            </p>

            {userInfo.detail ? (
              <p className="font-teletype text-[9px] text-muted-foreground uppercase print:text-black">
                {userInfo.detail}
              </p>
            ) : null}

            {/* Role-tailored metrics strip */}
            <div className="grid grid-cols-2 gap-2 border-t border-dashed border-foreground/30 pt-1.5 sm:grid-cols-4 print:border-black/30">
              {userInfo.role === "student" ? (
                <>
                  <div>
                    <span className="block font-teletype text-[9px] text-muted-foreground uppercase print:text-black/70">
                      Class Cohort
                    </span>
                    <strong className="block truncate font-teletype text-[9px] text-foreground uppercase print:text-black">
                      {defaultSection ? formatSection(defaultSection) : "Enrolled"}
                    </strong>
                  </div>
                  <div>
                    <span className="block font-teletype text-[9px] text-muted-foreground uppercase print:text-black/70">
                      Total Credits
                    </span>
                    <strong className="font-teletype text-[9px] text-foreground uppercase print:text-black">
                      {formatUnits(totalCredits)} Units
                    </strong>
                  </div>
                  <div>
                    <span className="block font-teletype text-[9px] text-muted-foreground uppercase print:text-black/70">
                      Subjects
                    </span>
                    <strong className="font-teletype text-[9px] text-foreground uppercase print:text-black">
                      {subjectRows.length} Enrolled
                    </strong>
                  </div>
                  <div>
                    <span className="block font-teletype text-[9px] text-muted-foreground uppercase print:text-black/70">
                      Class Slots
                    </span>
                    <strong className="font-teletype text-[9px] font-bold text-primary print:text-black">
                      {displayedSchedules.length} Weekly
                    </strong>
                  </div>
                </>
              ) : userInfo.role === "faculty" ? (
                <>
                  <div>
                    <span className="block font-teletype text-[9px] text-muted-foreground uppercase print:text-black/70">
                      Instructional Load
                    </span>
                    <strong className="font-teletype text-[9px] text-foreground uppercase print:text-black">
                      {formatUnits(totalCredits)} Units
                    </strong>
                  </div>
                  <div>
                    <span className="block font-teletype text-[9px] text-muted-foreground uppercase print:text-black/70">
                      Classes Handled
                    </span>
                    <strong className="font-teletype text-[9px] text-foreground uppercase print:text-black">
                      {facultyClassCount} Cohort{facultyClassCount === 1 ? "" : "s"}
                    </strong>
                  </div>
                  <div>
                    <span className="block font-teletype text-[9px] text-muted-foreground uppercase print:text-black/70">
                      Weekly Slots
                    </span>
                    <strong className="font-teletype text-[9px] text-foreground uppercase print:text-black">
                      {displayedSchedules.length} Slot{displayedSchedules.length === 1 ? "" : "s"}
                    </strong>
                  </div>
                  <div>
                    <span className="block font-teletype text-[9px] text-muted-foreground uppercase print:text-black/70">
                      Contact Time
                    </span>
                    <strong className="font-teletype text-[9px] font-bold text-primary print:text-black">
                      {totalWeeklyHours} hrs/wk
                    </strong>
                  </div>
                </>
              ) : userInfo.role === "admin" ? (
                <>
                  <div>
                    <span className="block font-teletype text-[9px] text-muted-foreground uppercase print:text-black/70">
                      Class Sections
                    </span>
                    <strong className="font-teletype text-[9px] text-foreground uppercase print:text-black">
                      {classSections.length} Sections
                    </strong>
                  </div>
                  <div>
                    <span className="block font-teletype text-[9px] text-muted-foreground uppercase print:text-black/70">
                      Total Slots
                    </span>
                    <strong className="font-teletype text-[9px] text-foreground uppercase print:text-black">
                      {allSchedules.length} Slots
                    </strong>
                  </div>
                  <div>
                    <span className="block font-teletype text-[9px] text-muted-foreground uppercase print:text-black/70">
                      Exceptions
                    </span>
                    <strong className="font-teletype text-[9px] font-bold text-primary print:text-black">
                      {enrollments.length} Enrolled
                    </strong>
                  </div>
                  <div>
                    <span className="block font-teletype text-[9px] text-muted-foreground uppercase print:text-black/70">
                      Subjects
                    </span>
                    <strong className="font-teletype text-[9px] text-foreground uppercase print:text-black">
                      {subjects.length} Catalog
                    </strong>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <span className="block font-teletype text-[9px] text-muted-foreground uppercase print:text-black/70">
                      Access
                    </span>
                    <strong className="font-teletype text-[9px] text-foreground uppercase print:text-black">
                      Public Register
                    </strong>
                  </div>
                  <div>
                    <span className="block font-teletype text-[9px] text-muted-foreground uppercase print:text-black/70">
                      Term
                    </span>
                    <strong className="font-teletype text-[9px] text-foreground uppercase print:text-black">
                      AY {academicYear}
                    </strong>
                  </div>
                  <div>
                    <span className="block font-teletype text-[9px] text-muted-foreground uppercase print:text-black/70">
                      Sections
                    </span>
                    <strong className="font-teletype text-[9px] text-foreground uppercase print:text-black">
                      {classSections.length} Active
                    </strong>
                  </div>
                  <div>
                    <span className="block font-teletype text-[9px] text-muted-foreground uppercase print:text-black/70">
                      Scheduled Slots
                    </span>
                    <strong className="font-teletype text-[9px] font-bold text-primary print:text-black">
                      {allSchedules.length} Slots
                    </strong>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex w-full flex-col justify-between gap-2 font-teletype text-[9px] lg:w-80 print:hidden">
            <div>
              <div className="mb-0.5 flex items-center justify-between font-teletype text-[9px] font-bold text-muted-foreground uppercase">
                <span>Academic Term</span>
                <span className="text-primary">Official Record</span>
              </div>
              <div className="border-2 border-foreground bg-secondary/50 p-1.5 text-center font-teletype font-bold text-foreground press-shadow-sm">
                AY {academicYear}
              </div>
            </div>

            <div className="space-y-1.5">
              <Button
                variant="default"
                size="lg"
                onClick={handlePrint}
                className="w-full font-teletype text-xs font-bold uppercase press-shadow-sm"
              >
                <Printer className="h-4 w-4" />
                Print Timetable
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* ── VIEW SWITCHER + FILTERS ────────────────────────────────────── */}
      <section className="space-y-3 border-2 border-foreground bg-secondary/30 p-3 press-shadow sm:p-4 print:hidden">
        <div className="flex flex-col justify-between gap-2 border-b-2 border-foreground/30 pb-2 md:flex-row md:items-center">
          <div className="min-w-0">
            <span className="bg-foreground px-2 py-0.5 font-teletype text-[9px] font-bold tracking-wider text-background uppercase">
              Timetable Desk
            </span>
            <h3 className="mt-0.5 font-grotesque text-base font-bold tracking-tight text-foreground uppercase sm:text-lg">
              {viewLabel}
            </h3>
            <p className="mt-0.5 font-teletype text-[9px] tracking-wide text-muted-foreground uppercase">
              {displayedSchedules.length} slot
              {displayedSchedules.length === 1 ? "" : "s"} ·{" "}
              {subjectRows.length} subject
              {subjectRows.length === 1 ? "" : "s"} · {classSections.length} class
              {classSections.length === 1 ? "" : "es"}
              {hasActiveFilters ? " · filtered" : ""}
            </p>
          </div>

          {isAdmin ? (
            <Button
              variant="outline"
              size="xs"
              onClick={() => setRosterDialogOpen(true)}
              className="font-teletype text-[9px] font-bold uppercase"
            >
              <Users className="h-3 w-3" />
              Enrollment Register ({enrollments.length})
            </Button>
          ) : null}
        </div>

        <div className="flex flex-row gap-2 items-end">
          {/* ── Primary controls: scope (where offered) ── */}
          <div className="min-w-[140px] flex-1 space-y-1">
            <label
              htmlFor="view-scope"
              className="block font-teletype text-[9px] font-bold tracking-widest text-muted-foreground uppercase"
            >
              View schedules for
            </label>
            <Combobox
              id="view-scope"
              value={viewScope}
              onValueChange={(next) => setViewScope(next as ViewScope)}
              options={scopeOptions}
              searchPlaceholder="Search views…"
              size="sm"
            />
          </div>

          {/* ── Cohort filters: course, major, year, section ── */}
          {showCohortFilters ? (
            <>
              <div className="min-w-[140px] flex-1 space-y-1">
                <label
                  htmlFor="student-course-filter"
                  className="block font-teletype text-[9px] font-bold tracking-widest text-muted-foreground uppercase"
                >
                  Course
                </label>
                <Combobox
                  id="student-course-filter"
                  value={studentCourseId}
                  onValueChange={(courseId) => {
                    setStudentCourseId(courseId);
                    setStudentMajorId("");
                  }}
                  options={studentCourseOptions}
                  searchPlaceholder="Search courses…"
                  size="sm"
                />
              </div>

              {hasMajorsForCourse ? (
                <div className="min-w-[140px] flex-1 space-y-1">
                  <label
                    htmlFor="student-major-filter"
                    className="block font-teletype text-[9px] font-bold tracking-widest text-muted-foreground uppercase"
                  >
                    Major
                  </label>
                  <Combobox
                    id="student-major-filter"
                    value={studentMajorId}
                    onValueChange={setStudentMajorId}
                    options={studentMajorOptions}
                    searchPlaceholder="Search majors…"
                    size="sm"
                  />
                </div>
              ) : null}

              <div className="min-w-[140px] flex-1 space-y-1">
                <label
                  htmlFor="student-year-filter"
                  className="block font-teletype text-[9px] font-bold tracking-widest text-muted-foreground uppercase"
                >
                  Year Level
                </label>
                <Combobox
                  id="student-year-filter"
                  value={studentYearLevel}
                  onValueChange={setStudentYearLevel}
                  options={studentYearOptions}
                  searchPlaceholder="Search year levels…"
                  size="sm"
                />
              </div>

              <div className="min-w-[140px] flex-1 space-y-1">
                <label
                  htmlFor="student-section-filter"
                  className="block font-teletype text-[9px] font-bold tracking-widest text-muted-foreground uppercase"
                >
                  Section
                </label>
                <Combobox
                  id="student-section-filter"
                  value={studentSection}
                  onValueChange={setStudentSection}
                  options={studentSectionOptions}
                  searchPlaceholder="Search sections…"
                  size="sm"
                />
              </div>
            </>
          ) : null}

          {/* ── Faculty filter (faculty scope only) ── */}
          {effectiveScope === "faculty" ? (
            <div className="min-w-[140px] flex-1 space-y-1">
              <label
                htmlFor="faculty-filter"
                className="block font-teletype text-[9px] font-bold tracking-widest text-muted-foreground uppercase"
              >
                Faculty member
              </label>
              <Combobox
                id="faculty-filter"
                value={selectedFacultyId}
                onValueChange={setSelectedFacultyId}
                options={faculty.map((person) => {
                  const name = `${person.first_name} ${person.last_name}`;
                  return {
                    value: person.id,
                    label: name,
                    hint: person.employee_id
                      ? `EMP #${person.employee_id}`
                      : undefined,
                  };
                })}
                searchPlaceholder="Search faculty…"
                size="sm"
              />
            </div>
          ) : null}

          {/* ── Clear filter ── */}
          {hasActiveFilters && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={clearFilters}
              className="h-8 shrink-0 font-teletype text-[9px] font-bold whitespace-nowrap uppercase"
            >
              Clear filters
            </Button>
          )}
        </div>
      </section>

      {/* ── ADMIN DESK ─────────────────────────────────────────────────── */}
      {isAdmin ? (
        <div className="print:hidden">
          <RegistrarDeskCard
            classSections={classSections}
            subjects={subjects}
            students={students}
            allSchedules={allSchedules}
            onCreateSection={openCreateSection}
            onCreateSubject={openCreateSubject}
            onCreateAssignment={openCreateAssignment}
            onCreateEnrollment={openCreateEnrollment}
          />
        </div>
      ) : null}

      {/* ── DAY FILTER + MATRIX ────────────────────────────────────────── */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-foreground pb-2 print:border-black">
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-foreground px-2 py-1 font-teletype text-xs font-bold tracking-wider text-background uppercase print:bg-black print:text-white">
              Weekly Grid
            </span>
            <span className="font-teletype text-xs text-muted-foreground uppercase print:text-black">
              {viewLabel} · {displayedSchedules.length} slot
              {displayedSchedules.length === 1 ? "" : "s"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1 print:hidden">
            <span className="mr-1 font-teletype text-[10px] font-bold text-muted-foreground uppercase">
              Day
            </span>
            {DAY_FILTERS.map((day) => {
              const isSelected = selectedDay === day.value;
              const hasClasses = day.value === "ALL" ? displayedSchedules.length > 0 : scheduledDays.has(day.value);
              const isToday = todayDayName === day.value;

              return (
                <Button
                  key={day.value}
                  variant={isSelected ? "default" : "outline"}
                  size="xs"
                  onClick={() => setSelectedDay(day.value)}
                  className="relative h-6 px-2 font-teletype text-[10px] font-bold"
                >
                  <span>{day.label}</span>
                  {hasClasses && day.value !== "ALL" ? (
                    <span
                      className="ml-1 size-1 rounded-full bg-primary"
                      title="Classes scheduled on this day"
                    />
                  ) : null}
                  {isToday ? (
                    <span className="ml-0.5 text-[8px] opacity-75">•</span>
                  ) : null}
                </Button>
              );
            })}
          </div>
        </div>

        {/* Scopes stay locked until the reader names what they want to see */}
        {lockedNotice ? (
          <div className="border-2 border-dashed border-foreground/40 bg-secondary/20 px-3 py-2 font-teletype text-[10px] leading-relaxed tracking-label text-muted-foreground uppercase print:hidden">
            {lockedNotice}
          </div>
        ) : null}

        {/* Weekly timetable grid — always rendered (empty cells when no schedule) */}
        <ScheduleMatrix
          schedules={displayedSchedules}
          timeSlots={timeSlots}
          days={displayedDays}
          isAdmin={isAdmin}
          onDelete={handleDeleteAssignment}
        />
      </section>

      {/* ── TWO PANELS ─────────────────────────────────────────────────── */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2 print:grid-cols-1 print:gap-4">
        {/* Curricular Load Card */}
        <Card className="border-2 border-foreground bg-card press-shadow print:border-black print:press-shadow-none">
          <CardHeader className="border-b-2 border-foreground pb-3 print:border-black">
            <div className="flex items-center justify-between">
              <span className="font-teletype text-[9px] font-bold tracking-wider text-primary uppercase print:text-black">
                Curricular Load
              </span>
              <Badge variant="outline" size="sm" className="font-teletype text-[8px] font-bold uppercase print:border-black">
                {subjectRows.length} {subjectRows.length === 1 ? "Subject" : "Subjects"}
              </Badge>
            </div>
            <CardTitle className="font-grotesque text-xl font-bold uppercase text-foreground print:text-black">
              Subject Register
            </CardTitle>
            <CardDescription>
              Official breakdown of lectures, laboratory practicums, and credit units.
            </CardDescription>
          </CardHeader>

          <CardContent className="pt-4">
            {subjectRows.length === 0 ? (
              <CardEmptyState
                icon={<BookOpen className="size-5" />}
                title="No Curricular Load"
                description="No subjects are attached to this view. Choose a class section or faculty member to inspect the weekly syllabus."
              />
            ) : (
              <div className="press-scrollbar max-h-96 space-y-2.5 overflow-y-auto pr-1 print:max-h-none print:overflow-visible">
                {subjectRows.map((row) => (
                  <div
                    key={row.subject?.id ?? row.slots[0]?.subject_id}
                    className="border-2 border-foreground/40 bg-secondary/15 p-2.5 font-teletype text-xs print:border-black"
                  >
                    <div className="flex items-center justify-between gap-2 font-bold">
                      <span className="font-grotesque text-sm font-bold tracking-wide text-primary print:text-black">
                        {row.subject?.code ?? "SUBJ"}
                      </span>
                      <Badge variant="secondary" size="sm" className="font-teletype text-[8px] font-bold uppercase">
                        {formatUnits(row.subject?.units ?? 0)} units
                      </Badge>
                    </div>

                    <div className="mt-0.5">
                      <span className="font-press-serif text-xs font-bold text-foreground print:text-black">
                        {row.subject?.name ?? "Untitled subject"}
                      </span>
                    </div>

                    {isAdmin && row.subject ? (
                      <div className="mt-1 print:hidden">
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => {
                            setEditingSubject(row.subject);
                            setSubjectDialogOpen(true);
                          }}
                          className="h-5 px-1.5 font-teletype text-[8px] font-bold uppercase"
                        >
                          Edit Subject
                        </Button>
                      </div>
                    ) : null}

                    <div className="mt-2 space-y-1 border-t border-dashed border-foreground/20 pt-1.5 text-[10px] text-muted-foreground print:text-black">
                      {row.slots.map((slot) => (
                        <div
                          key={slot.id}
                          className="flex items-center justify-between gap-2 border-b border-foreground/10 pb-0.5 last:border-b-0"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="border border-foreground/30 px-1 py-px font-teletype text-[8px] font-bold uppercase">
                              {subjectTypeShort(slot.subject_type)}
                            </span>
                            <span>
                              {slot.day_of_week} {slot.start_time.slice(0, 5)}–
                              {slot.end_time.slice(0, 5)}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-foreground print:text-black">
                              {slot.room ?? "Room TBD"}
                            </span>
                            {isAdmin ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingAssignment(slot);
                                  setAssignmentDialogOpen(true);
                                }}
                                className="border border-foreground/40 px-1 font-teletype text-[8px] font-bold uppercase hover:bg-foreground hover:text-background print:hidden"
                              >
                                Edit
                              </button>
                            ) : null}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>

          <CardFooter className="flex flex-col gap-2 border-t-2 border-foreground pt-3 print:border-black">
            <div className="flex w-full items-center justify-between font-teletype text-[10px] font-bold uppercase">
              <span className="text-muted-foreground print:text-black/70">Total Accredited Credits</span>
              <span className="text-foreground text-sm print:text-black">
                {formatUnits(totalCredits)} UNITS
              </span>
            </div>
            <div className="flex w-full items-center justify-between font-teletype text-[9px] text-muted-foreground print:text-black/70">
              <span>Weekly Lecture: {lectureHours} hrs</span>
              <span>•</span>
              <span>Weekly Lab: {labHours} hrs</span>
              <span>•</span>
              <span>Total: {totalWeeklyHours} hrs/wk</span>
            </div>
            {isAdmin ? (
              <Button
                variant="outline"
                size="xs"
                onClick={openCreateSubject}
                className="w-full font-teletype text-[10px] font-bold uppercase print:hidden"
              >
                + Add Subject to Catalog
              </Button>
            ) : null}
          </CardFooter>
        </Card>

        {/* Term Directory / Summary Card */}
        <Card className="border-2 border-foreground bg-card press-shadow print:border-black print:press-shadow-none">
          <CardHeader className="border-b-2 border-foreground pb-3 print:border-black">
            <div className="flex items-center justify-between">
              <span className="font-teletype text-[9px] font-bold tracking-wider text-primary uppercase print:text-black">
                Registrar Record
              </span>
              <Badge variant="outline" size="sm" className="font-teletype text-[8px] font-bold uppercase print:border-black">
                AY {academicYear}
              </Badge>
            </div>
            <CardTitle className="font-grotesque text-xl font-bold uppercase text-foreground print:text-black">
              {isAdmin ? "Class Section Directory" : "Academic Term Summary"}
            </CardTitle>
            <CardDescription>
              {isAdmin
                ? "Manage published class sections, cohort advisers, and curricular capacity."
                : "Term statistics and registrar guidelines for instructional timetables."}
            </CardDescription>
          </CardHeader>

          <CardContent className="pt-4">
            {isAdmin ? (
              classSections.length === 0 ? (
                <CardEmptyState
                  icon={<Building className="size-5" />}
                  title="No Class Sections"
                  description="No class sections are recorded for this academic year. Create a cohort to begin scheduling."
                />
              ) : (
                <ul className="press-scrollbar max-h-96 space-y-2 overflow-y-auto pr-1 print:max-h-none print:overflow-visible">
                  {classSections.map((section) => (
                    <li
                      key={section.id}
                      className="border-2 border-foreground/40 bg-secondary/15 p-2.5 print:border-black"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-teletype text-xs">
                          <strong className="block font-grotesque text-sm font-bold text-foreground uppercase print:text-black">
                            {formatSection(section)}
                          </strong>
                          <span className="text-[10px] text-muted-foreground print:text-black">
                            {section.adviser
                              ? `Adviser: ${section.adviser.first_name} ${section.adviser.last_name}`
                              : "No adviser assigned"}
                          </span>
                          <span className="mt-1 flex gap-2 text-[10px] text-muted-foreground print:text-black">
                            <span>{section.subject_count ?? 0} subjects</span>
                            <span>·</span>
                            <span>{section.student_count ?? 0} students</span>
                          </span>
                        </div>
                        <div className="flex shrink-0 flex-col gap-1 print:hidden">
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={() => {
                              setEditingSection(section);
                              setSectionDialogOpen(true);
                            }}
                            className="h-6 font-teletype text-[9px] font-bold uppercase"
                          >
                            Edit
                          </Button>
                          <Button
                            type="button"
                            variant="destructive"
                            size="xs"
                            onClick={() => handleDeleteSection(section)}
                            className="h-6 font-teletype text-[9px] font-bold uppercase"
                          >
                            Delete
                          </Button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )
            ) : (
              <div className="space-y-4">
                <ul className="space-y-2 font-teletype text-xs">
                  <SummaryRow label="Registered Class Sections" value={classSections.length} />
                  <SummaryRow label="Weekly Curricular Slots" value={allSchedules.length} />
                  <SummaryRow label="Subject Catalog Offerings" value={subjects.length} />
                  <SummaryRow label="Official Student Body" value={totalStudents} />
                </ul>
                <div className="border-t-2 border-dashed border-foreground/30 pt-3">
                  <p className="font-press-serif text-xs italic leading-relaxed text-muted-foreground print:text-black">
                    ✦ Regular curricular load is automatically mapped from each class section&apos;s
                    published syllabus. Irregular student exceptions — sit-in approvals, added subjects,
                    and dropped subjects — are preserved in the exception register under CIT Academic Folio 18.
                  </p>
                </div>
              </div>
            )}
          </CardContent>

          <CardFooter className="mt-auto flex items-center justify-between border-t-2 border-foreground pt-3 font-teletype text-[9px] text-muted-foreground uppercase print:border-black print:text-black">
            <span className="flex items-center gap-1.5">
              <GraduationCap className="h-3.5 w-3.5 text-primary print:text-black" />
              <span>AY {academicYear} Official Syllabus</span>
            </span>
            <span>CIT Registrar Archive</span>
          </CardFooter>
        </Card>
      </section>

      <footer className="flex flex-col items-center justify-between gap-2 border-t-2 border-foreground pt-3 font-teletype text-[10px] text-muted-foreground uppercase sm:flex-row print:border-black print:text-black">
        <span>Official Class Timetable • College of Industrial Technology</span>
        <span>
          {viewLabel} • Term AY {academicYear}
        </span>
      </footer>

      {/* ── DIALOGS ────────────────────────────────────────────────────── */}
      <SubjectDialog
        key={`subject-${subjectDialogOpen ? "open" : "closed"}-${editingSubject?.id ?? "new"}`}
        subject={editingSubject}
        open={subjectDialogOpen}
        onOpenChange={setSubjectDialogOpen}
        onSuccess={handleRefresh}
      />

      <ClassSectionDialog
        key={`section-${sectionDialogOpen ? "open" : "closed"}-${editingSection?.id ?? "new"}`}
        section={editingSection}
        open={sectionDialogOpen}
        onOpenChange={setSectionDialogOpen}
        onSuccess={handleRefresh}
        courses={courses}
        majors={majors}
        faculty={faculty}
        defaultAcademicYear={academicYear}
      />

      <SubjectAssignmentDialog
        key={`assignment-${assignmentDialogOpen ? "open" : "closed"}-${editingAssignment?.id ?? "new"}`}
        assignment={editingAssignment}
        open={assignmentDialogOpen}
        onOpenChange={setAssignmentDialogOpen}
        onSuccess={handleRefresh}
        classSections={sectionOptions}
        subjects={subjects}
        faculty={faculty}
        defaultAcademicYear={academicYear}
        onOpenClassSectionDialog={() => {
          setAssignmentDialogOpen(false);
          openCreateSection();
        }}
        onOpenSubjectDialog={() => {
          setAssignmentDialogOpen(false);
          openCreateSubject();
        }}
      />

      <StudentEnrollmentDialog
        key={`enrollment-${enrollmentDialogOpen ? "open" : "closed"}-${editingEnrollment?.id ?? "new"}`}
        enrollment={editingEnrollment}
        open={enrollmentDialogOpen}
        onOpenChange={setEnrollmentDialogOpen}
        onSuccess={handleRefresh}
        students={students}
        subjects={subjects}
        classSections={sectionOptions}
        defaultAcademicYear={academicYear}
      />

      <EnrollmentRosterDialog
        enrollments={enrollments}
        open={rosterDialogOpen}
        onOpenChange={setRosterDialogOpen}
        onSuccess={handleRefresh}
        academicYear={academicYear}
        onOpenAdd={openCreateEnrollment}
        onEdit={(enrollment) => {
          setEditingEnrollment(enrollment);
          setEnrollmentDialogOpen(true);
        }}
      />
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: number }) {
  return (
    <li className="flex items-center justify-between gap-2 border-b border-dashed border-foreground/20 py-1.5 last:border-b-0 print:border-black/30">
      <span className="text-muted-foreground uppercase print:text-black/70">{label}</span>
      <strong className="font-grotesque text-sm font-bold text-foreground print:text-black">{value}</strong>
    </li>
  );
}
