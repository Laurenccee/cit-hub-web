"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  CalendarDays,
  GraduationCap,
  Printer,
  RefreshCw,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { CardEmptyState } from "@/components/shared/CardEmptyState";
import { cn } from "@/lib/utils";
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
  deleteClassSectionAction,
  deleteSubjectAssignmentAction,
} from "@/features/schedule/action";
import ScheduleRegister from "@/features/schedule/components/ScheduleRegister";
import SubjectDialog from "@/features/schedule/components/SubjectDialog";
import ClassSectionDialog from "@/features/schedule/components/ClassSectionDialog";
import SubjectAssignmentDialog from "@/features/schedule/components/SubjectAssignmentDialog";
import StudentEnrollmentDialog from "@/features/schedule/components/StudentEnrollmentDialog";
import EnrollmentRosterDialog from "@/features/schedule/components/EnrollmentRosterDialog";
import RegistrarDeskCard from "@/features/schedule/components/RegistrarDeskCard";
import type { ScheduleUserInfo } from "./page";

type ViewFilter = "class" | "my" | "faculty" | "master";
type DayFilter = "ALL" | "MON" | "TUE" | "WED" | "THU" | "FRI";

const DAY_FILTERS: Array<{ value: DayFilter; label: string }> = [
  { value: "ALL", label: "WEEK" },
  { value: "MON", label: "MON" },
  { value: "TUE", label: "TUE" },
  { value: "WED", label: "WED" },
  { value: "THU", label: "THU" },
  { value: "FRI", label: "FRI" },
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
  const [isPending, startTransition] = useTransition();

  const canUsePersonal =
    userInfo.role === "student" || userInfo.role === "faculty";
  const canUseMaster = isAdmin || userInfo.role === "guest";

  const [viewFilter, setViewFilter] = useState<ViewFilter>(() =>
    canUsePersonal ? "my" : "class",
  );
  const [selectedDay, setSelectedDay] = useState<DayFilter>("ALL");
  const [selectedSectionId, setSelectedSectionId] = useState(
    defaultSectionId ?? classSections[0]?.id ?? "",
  );
  const [selectedFacultyId, setSelectedFacultyId] = useState(
    faculty[0]?.id ?? "",
  );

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

  const activeSection =
    classSections.find((section) => section.id === selectedSectionId) ?? null;

  const displayedSchedules = useMemo<ClassSchedule[]>(() => {
    if (viewFilter === "my") return personalSchedules;
    if (viewFilter === "master") return allSchedules;
    if (viewFilter === "faculty") {
      if (!selectedFacultyId) return allSchedules;
      return allSchedules.filter(
        (row) => row.teacher_id === selectedFacultyId,
      );
    }
    if (!selectedSectionId) return [];
    return allSchedules.filter(
      (row) => row.class_section_id === selectedSectionId,
    );
  }, [
    viewFilter,
    personalSchedules,
    allSchedules,
    selectedFacultyId,
    selectedSectionId,
  ]);

  const registerSchedules = useMemo(
    () =>
      selectedDay === "ALL"
        ? displayedSchedules
        : displayedSchedules.filter((row) => row.day_of_week === selectedDay),
    [displayedSchedules, selectedDay],
  );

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

  const roster = useMemo(() => {
    if (!isAdmin || viewFilter !== "class" || !activeSection) return [];
    return students.filter(
      (student) =>
        (student.course_id ?? null) === (activeSection.course_id ?? null) &&
        (student.major_id ?? null) === (activeSection.major_id ?? null) &&
        student.year_level === activeSection.year_level &&
        student.section === activeSection.section,
    );
  }, [isAdmin, viewFilter, activeSection, students]);

  const totalStudents = useMemo(
    () =>
      classSections.reduce(
        (sum, section) => sum + (section.student_count ?? 0),
        0,
      ),
    [classSections],
  );

  const facultyClasses = useMemo(() => {
    const isFacultyView =
      viewFilter === "faculty" ||
      (viewFilter === "my" && userInfo.role === "faculty");
    if (!isFacultyView) return [];
    const bySection = new Map<string, ClassSchedule>();
    for (const row of displayedSchedules) {
      if (!bySection.has(row.class_section_id)) {
        bySection.set(row.class_section_id, row);
      }
    }
    return [...bySection.values()];
  }, [viewFilter, displayedSchedules, userInfo.role]);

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
    viewFilter === "class"
      ? activeSection
        ? formatSection(activeSection)
        : "No class section selected"
      : viewFilter === "my"
        ? "Personal timetable"
        : viewFilter === "faculty"
          ? "Instructional faculty load"
          : "Master class register";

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
    <div className="space-y-8 font-press-serif">
      {/* ── DOSSIER + CONTROLS ─────────────────────────────────────────── */}
      <section className="border-2 border-foreground bg-card p-4 press-shadow-heavy sm:p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:justify-between">
          <div className="flex-1 space-y-2 border-b border-foreground/30 pb-4 lg:border-r lg:border-b-0 lg:pr-6 lg:pb-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="bg-primary px-2 py-0.5 font-teletype text-xs font-bold tracking-wider text-primary-foreground uppercase">
                {ROLE_LABEL[userInfo.role]}
              </span>
              <span className="font-teletype text-[10px] font-bold text-muted-foreground uppercase">
                Term record · AY {academicYear}
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 pt-1">
              <h2 className="font-grotesque text-2xl font-bold tracking-tight text-foreground uppercase sm:text-3xl">
                {userInfo.name}
              </h2>
              <span className="border-2 border-foreground bg-secondary px-2 py-0.5 font-teletype text-xs font-bold tracking-wider text-primary">
                {userInfo.identifier}
              </span>
            </div>

            <p className="font-press-serif text-xs italic text-muted-foreground sm:text-sm">
              {userInfo.subtitle}
            </p>

            {userInfo.detail ? (
              <p className="font-teletype text-[10px] text-muted-foreground uppercase">
                {userInfo.detail}
              </p>
            ) : null}

            <div className="grid grid-cols-2 gap-3 border-t border-dashed border-foreground/30 pt-2 sm:grid-cols-4">
              <div>
                <span className="block font-teletype text-[10px] text-muted-foreground uppercase">
                  Standing
                </span>
                <strong className="font-teletype text-xs text-foreground uppercase">
                  {ROLE_LABEL[userInfo.role]}
                </strong>
              </div>
              <div>
                <span className="block font-teletype text-[10px] text-muted-foreground uppercase">
                  Class Sections
                </span>
                <strong className="font-teletype text-xs text-foreground">
                  {classSections.length}
                </strong>
              </div>
              <div>
                <span className="block font-teletype text-[10px] text-muted-foreground uppercase">
                  Scheduled Slots
                </span>
                <strong className="font-teletype text-xs text-foreground">
                  {displayedSchedules.length}
                </strong>
              </div>
              <div>
                <span className="block font-teletype text-[10px] text-muted-foreground uppercase">
                  Exceptions
                </span>
                <strong className="font-teletype text-xs font-bold text-primary">
                  {enrollments.length}
                </strong>
              </div>
            </div>
          </div>

          <div className="flex w-full flex-col justify-between gap-3 font-teletype text-xs lg:w-80">
            <div>
              <div className="mb-1 flex items-center justify-between font-teletype text-[10px] font-bold text-muted-foreground uppercase">
                <span>Academic Term</span>
                <span className="text-primary">Official Record</span>
              </div>
              <div className="border-2 border-foreground bg-secondary/50 p-2 text-center font-teletype font-bold text-foreground press-shadow-sm">
                AY {academicYear}
              </div>
            </div>

            <div className="space-y-2">
              <Button
                variant="default"
                size="sm"
                onClick={handlePrint}
                className="w-full font-teletype text-xs font-bold uppercase press-shadow-sm"
              >
                <Printer className="h-3.5 w-3.5" />
                Print Timetable
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                disabled={isPending}
                className="w-full font-teletype text-xs font-bold uppercase"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {isPending ? "Refreshing…" : "Refresh Register"}
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* ── VIEW SWITCHER + FILTERS ────────────────────────────────────── */}
      <section className="space-y-4 border-2 border-foreground bg-secondary/30 p-4 press-shadow sm:p-5">
        <div className="flex flex-col justify-between gap-3 border-b-2 border-foreground/30 pb-3 md:flex-row md:items-center">
          <div>
            <span className="bg-foreground px-2 py-0.5 font-teletype text-[10px] font-bold tracking-wider text-background uppercase">
              Timetable Desk
            </span>
            <h3 className="mt-1 font-grotesque text-lg font-bold tracking-tight text-foreground uppercase sm:text-xl">
              {viewLabel}
            </h3>
          </div>

          {isAdmin ? (
            <Button
              variant="outline"
              size="xs"
              onClick={() => setRosterDialogOpen(true)}
              className="font-teletype text-[10px] font-bold uppercase"
            >
              <Users className="h-3.5 w-3.5" />
              Enrollment Register ({enrollments.length})
            </Button>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
          <div className="space-y-1 md:col-span-5">
            <span className="block font-teletype text-[10px] font-bold text-muted-foreground uppercase">
              View
            </span>
            <div className="grid grid-cols-2 gap-1.5 font-teletype text-xs">
              <ViewButton
                active={viewFilter === "class"}
                onClick={() => setViewFilter("class")}
                label="By Class"
              />
              {canUsePersonal ? (
                <ViewButton
                  active={viewFilter === "my"}
                  onClick={() => setViewFilter("my")}
                  label="My Timetable"
                />
              ) : null}
              <ViewButton
                active={viewFilter === "faculty"}
                onClick={() => setViewFilter("faculty")}
                label="By Faculty"
              />
              {canUseMaster ? (
                <ViewButton
                  active={viewFilter === "master"}
                  onClick={() => setViewFilter("master")}
                  label="Master Register"
                />
              ) : null}
            </div>
          </div>

          {viewFilter === "class" ? (
            <div className="space-y-1 md:col-span-7">
              <label
                htmlFor="class-section-filter"
                className="block font-teletype text-[10px] font-bold text-muted-foreground uppercase"
              >
                Class Section
              </label>
              <Select
                id="class-section-filter"
                value={selectedSectionId}
                onChange={(event) => setSelectedSectionId(event.target.value)}
                className="h-9 border-2 border-foreground py-1 text-xs"
              >
                {sectionOptions.length === 0 ? (
                  <option value="">No class sections on file</option>
                ) : null}
                {sectionOptions.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.label}
                  </option>
                ))}
              </Select>
            </div>
          ) : null}

          {viewFilter === "faculty" ? (
            <div className="space-y-1 md:col-span-7">
              <label
                htmlFor="faculty-filter"
                className="block font-teletype text-[10px] font-bold text-muted-foreground uppercase"
              >
                Instructional Faculty
              </label>
              <Select
                id="faculty-filter"
                value={selectedFacultyId}
                onChange={(event) => setSelectedFacultyId(event.target.value)}
                className="h-9 border-2 border-foreground py-1 text-xs"
              >
                <option value="">All Instructional Staff</option>
                {faculty.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.first_name} {person.last_name}
                    {person.employee_id ? ` (EMP #${person.employee_id})` : ""}
                  </option>
                ))}
              </Select>
            </div>
          ) : null}

          {viewFilter === "my" || viewFilter === "master" ? (
            <p className="font-press-serif text-xs italic text-muted-foreground md:col-span-7">
              {viewFilter === "my"
                ? "Your own class load, plus any sit-in, added, or dropped subject exceptions."
                : "Every subject assignment in the term, across all class sections."}
            </p>
          ) : null}
        </div>
      </section>

      {/* ── ADMIN DESK ─────────────────────────────────────────────────── */}
      {isAdmin ? (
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
      ) : null}

      {/* ── DAY FILTER + REGISTER ──────────────────────────────────────── */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-foreground pb-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-foreground px-2 py-1 font-teletype text-xs font-bold tracking-wider text-background uppercase">
              Timetable Register
            </span>
            <span className="font-teletype text-xs text-muted-foreground uppercase">
              {viewLabel} · {registerSchedules.length} class
              {registerSchedules.length === 1 ? "" : "es"}
              {selectedDay === "ALL" ? "" : ` on ${selectedDay}`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            <span className="mr-1 font-teletype text-[10px] font-bold text-muted-foreground uppercase">
              Day
            </span>
            {DAY_FILTERS.map((day) => (
              <Button
                key={day.value}
                variant={selectedDay === day.value ? "default" : "outline"}
                size="xs"
                onClick={() => setSelectedDay(day.value)}
                className="h-6 px-2 font-teletype text-[10px] font-bold"
              >
                {day.label}
              </Button>
            ))}
          </div>
        </div>

        {registerSchedules.length === 0 ? (
          <CardEmptyState
            icon={<CalendarDays className="h-5 w-5" />}
            title="No scheduled classes"
            description={
              displayedSchedules.length > 0
                ? `No class blocks fall on ${selectedDay}. Switch back to WEEK or pick another day.`
                : viewFilter === "class"
                  ? sectionOptions.length === 0
                    ? "No class sections are on file for this term. An admin can create one from the registrar controls, then assign its subjects."
                    : "This class section has no subject assignments yet. An admin can assign subjects from the registrar controls."
                  : viewFilter === "my"
                    ? "Your class load has no scheduled slots yet. Once an admin assigns subjects to your class section, they appear here."
                    : "There are no timetable entries for this view in the current term."
            }
          />
        ) : (
          <ScheduleRegister
            schedules={registerSchedules}
            isAdmin={isAdmin}
            onDelete={handleDeleteAssignment}
          />
        )}
      </section>

      {/* ── THREE PANELS ───────────────────────────────────────────────── */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {/* Subject register */}
        <article className="flex flex-col border-2 border-foreground bg-card p-5 press-shadow">
          <div className="mb-3 border-b-2 border-foreground pb-2">
            <span className="block font-teletype text-[10px] font-bold tracking-wider text-primary uppercase">
              Curricular Load
            </span>
            <h3 className="font-grotesque text-xl font-bold tracking-tight text-foreground uppercase">
              Subject Register
            </h3>
          </div>

          {subjectRows.length === 0 ? (
            <p className="font-press-serif text-xs italic text-muted-foreground">
              No subjects are attached to this view yet.
            </p>
          ) : (
            <div className="space-y-2">
              {subjectRows.map((row) => (
                <div
                  key={row.subject?.id ?? row.slots[0]?.subject_id}
                  className="border-2 border-foreground bg-card p-2 font-teletype text-xs"
                >
                  <div className="flex items-center justify-between gap-2 font-bold">
                    <span className="text-primary">
                      {row.subject?.code ?? "SUBJ"}
                    </span>
                    <span>{row.subject?.units ?? 0} units</span>
                  </div>
                  <div className="font-press-serif text-[11px] font-bold text-foreground">
                    {row.subject?.name ?? "Untitled subject"}
                  </div>
                  {isAdmin && row.subject ? (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSubject(row.subject);
                        setSubjectDialogOpen(true);
                      }}
                      className="mt-1 border border-foreground/40 px-1 font-teletype text-[8px] font-bold uppercase hover:bg-foreground hover:text-background"
                    >
                      Edit subject
                    </button>
                  ) : null}
                  <div className="mt-1 space-y-0.5 text-[10px] text-muted-foreground">
                    {row.slots.map((slot) => (
                      <div
                        key={slot.id}
                        className="flex items-center justify-between gap-2"
                      >
                        <span>
                          {slot.day_of_week} {slot.start_time.slice(0, 5)}–
                          {slot.end_time.slice(0, 5)}
                        </span>
                        <span>{slot.room ?? "Room TBD"}</span>
                        {isAdmin ? (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingAssignment(slot);
                              setAssignmentDialogOpen(true);
                            }}
                            className="border border-foreground/40 px-1 font-teletype text-[8px] font-bold uppercase hover:bg-foreground hover:text-background"
                          >
                            Edit
                          </button>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-auto space-y-2 pt-4">
            <div className="flex items-center justify-between border-t border-foreground/30 pt-2 font-teletype text-[10px] font-bold uppercase">
              <span className="text-muted-foreground">Total units</span>
              <span className="text-foreground">
                {subjectRows.reduce(
                  (total, row) => total + (row.subject?.units ?? 0),
                  0,
                )}
              </span>
            </div>
            {isAdmin ? (
              <Button
                variant="outline"
                size="xs"
                onClick={() => {
                  setEditingSubject(null);
                  setSubjectDialogOpen(true);
                }}
                className="w-full font-teletype text-[10px] font-bold uppercase"
              >
                + Add Subject to Catalog
              </Button>
            ) : null}
          </div>
        </article>

        {/* Roster / exceptions */}
        <article className="flex flex-col border-2 border-foreground bg-card p-5 press-shadow">
          <div className="mb-3 border-b-2 border-foreground pb-2">
            <span className="block font-teletype text-[10px] font-bold tracking-wider text-primary uppercase">
              Attendance Roll
            </span>
            <h3 className="font-grotesque text-xl font-bold tracking-tight text-foreground uppercase">
              {viewFilter === "class"
                ? "Class Roster"
                : viewFilter === "my"
                  ? userInfo.role === "faculty"
                    ? "Teaching Load"
                    : "My Exceptions"
                  : viewFilter === "faculty"
                    ? "Assigned Classes"
                    : "Register Summary"}
            </h3>
          </div>

          {viewFilter === "class" ? (
            !isAdmin ? (
              activeSection ? (
                <div className="space-y-2 font-teletype text-xs">
                  <div className="border-2 border-dashed border-foreground/40 bg-secondary/20 p-2">
                    <span className="block text-[10px] font-bold text-muted-foreground uppercase">
                      Class Adviser
                    </span>
                    <strong className="block text-foreground">
                      {activeSection.adviser
                        ? `${activeSection.adviser.first_name} ${activeSection.adviser.last_name}`
                        : "No adviser assigned"}
                    </strong>
                  </div>
                  <SummaryRow
                    label="Subjects assigned"
                    value={activeSection.subject_count ?? 0}
                  />
                  <SummaryRow
                    label="Students enrolled"
                    value={activeSection.student_count ?? 0}
                  />
                  <p className="font-press-serif text-[11px] italic leading-relaxed text-muted-foreground">
                    The class roll — student names and student numbers — is kept
                    by the registrar and is not published on the public
                    timetable.
                  </p>
                </div>
              ) : (
                <p className="font-press-serif text-xs italic text-muted-foreground">
                  No class section selected.
                </p>
              )
            ) : roster.length === 0 ? (
              <p className="font-press-serif text-xs italic text-muted-foreground">
                No students match this class cohort yet.
              </p>
            ) : (
              <ul className="divide-y divide-dashed divide-foreground/30">
                {roster.map((student) => (
                  <li
                    key={student.id}
                    className="flex items-center justify-between gap-2 py-1.5 font-teletype text-xs"
                  >
                    <span>
                      <strong className="block text-foreground">
                        {student.last_name}, {student.first_name}
                      </strong>
                      <span className="text-[10px] text-muted-foreground">
                        {student.student_id
                          ? `#${student.student_id}`
                          : "No student ID"}
                      </span>
                    </span>
                    <Badge
                      variant="outline"
                      size="sm"
                      className="font-teletype text-[8px] font-bold uppercase"
                    >
                      {student.section ?? "—"}
                    </Badge>
                  </li>
                ))}
              </ul>
            )
          ) : null}

          {viewFilter === "my" && userInfo.role !== "faculty" ? (
            enrollments.length === 0 ? (
              <p className="font-press-serif text-xs italic text-muted-foreground">
                No sit-in, added, or dropped subjects on file. Your timetable is
                the regular class load.
              </p>
            ) : (
              <ul className="space-y-2">
                {enrollments.map((enrollment) => (
                  <li
                    key={enrollment.id}
                    className="border-2 border-foreground/40 bg-secondary/20 p-2 font-teletype text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-primary">
                        {enrollment.subjects?.code ?? "SUBJ"}
                      </strong>
                      <Badge
                        variant="outline"
                        size="sm"
                        className="font-teletype text-[8px] font-bold uppercase"
                      >
                        {enrollment.enrollment_type.replace("_", "-")}
                      </Badge>
                    </div>
                    <span className="block font-press-serif text-[11px] italic text-muted-foreground">
                      {enrollment.subjects?.name ?? "Subject"}
                    </span>
                  </li>
                ))}
              </ul>
            )
          ) : null}

          {viewFilter === "faculty" ||
          (viewFilter === "my" && userInfo.role === "faculty") ? (
            facultyClasses.length === 0 ? (
              <p className="font-press-serif text-xs italic text-muted-foreground">
                No classes assigned for the current term.
              </p>
            ) : (
              <ul className="divide-y divide-dashed divide-foreground/30">
                {facultyClasses.map((row) => (
                  <li
                    key={row.class_section_id}
                    className="py-1.5 font-teletype text-xs"
                  >
                    <strong className="block text-foreground">
                      {row.courses?.code ?? "CLASS"}
                      {row.majors?.code ? ` ${row.majors.code}` : ""} —{" "}
                      {row.year_level} Sec {row.section}
                    </strong>
                    <span className="text-[10px] text-muted-foreground">
                      {row.subjects?.code ?? "Subject"}
                    </span>
                  </li>
                ))}
              </ul>
            )
          ) : null}

          {viewFilter === "master" ? (
            <ul className="space-y-1 font-teletype text-xs">
              <SummaryRow label="Class sections" value={classSections.length} />
              <SummaryRow
                label="Subject assignments"
                value={allSchedules.length}
              />
              <SummaryRow
                label="Registered students"
                value={totalStudents}
              />
              <SummaryRow
                label="Student exceptions"
                value={enrollments.length}
              />
            </ul>
          ) : null}

          <div className="mt-auto flex items-center gap-2 border-t border-foreground/30 pt-3">
            <Users className="h-4 w-4 text-muted-foreground" />
            <span className="font-teletype text-[10px] uppercase text-muted-foreground">
              {viewFilter === "class"
                ? isAdmin
                  ? `${roster.length} student${roster.length === 1 ? "" : "s"} in this cohort`
                  : `${activeSection?.student_count ?? 0} students in this cohort`
                : viewFilter === "my"
                  ? `${personalSchedules.length} scheduled slot${personalSchedules.length === 1 ? "" : "s"}`
                  : `${totalStudents} students on the register`}
            </span>
          </div>
        </article>

        {/* Registrar directory / summary */}
        <article className="flex flex-col border-2 border-foreground bg-card p-5 press-shadow">
          <div className="mb-3 border-b-2 border-foreground pb-2">
            <span className="block font-teletype text-[10px] font-bold tracking-wider text-primary uppercase">
              Registrar Record
            </span>
            <h3 className="font-grotesque text-xl font-bold tracking-tight text-foreground uppercase">
              {isAdmin ? "Class Section Directory" : "Term Summary"}
            </h3>
          </div>

          {isAdmin ? (
            classSections.length === 0 ? (
              <p className="font-press-serif text-xs italic text-muted-foreground">
                No class sections on file. Create one to begin scheduling.
              </p>
            ) : (
              <ul className="space-y-2">
                {classSections.map((section) => (
                  <li
                    key={section.id}
                    className="border-2 border-foreground/40 bg-secondary/20 p-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-teletype text-xs">
                        <strong className="block text-foreground">
                          {formatSection(section)}
                        </strong>
                        <span className="text-[10px] text-muted-foreground">
                          {section.adviser
                            ? `Adviser: ${section.adviser.first_name} ${section.adviser.last_name}`
                            : "No adviser assigned"}
                        </span>
                        <span className="mt-0.5 flex gap-2 text-[10px] text-muted-foreground">
                          <span>{section.subject_count ?? 0} subjects</span>
                          <span>·</span>
                          <span>{section.student_count ?? 0} students</span>
                        </span>
                      </div>
                      <div className="flex shrink-0 flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSection(section);
                            setSectionDialogOpen(true);
                          }}
                          className="border border-foreground px-1.5 py-0.5 font-teletype text-[9px] font-bold uppercase hover:bg-foreground hover:text-background"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSection(section)}
                          className="border border-destructive/50 px-1.5 py-0.5 font-teletype text-[9px] font-bold text-destructive uppercase hover:bg-destructive/10"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )
          ) : (
            <div className="space-y-3">
              <ul className="space-y-1 font-teletype text-xs">
                <SummaryRow label="Class sections" value={classSections.length} />
                <SummaryRow
                  label="Subject slots"
                  value={allSchedules.length}
                />
                <SummaryRow label="Subjects" value={subjects.length} />
                <SummaryRow label="Students" value={totalStudents} />
              </ul>
              <p className="border-t border-foreground/30 pt-2 font-press-serif text-[11px] italic leading-relaxed text-muted-foreground">
                Regular load is derived from each class section&apos;s subject
                assignments. Student exceptions — sit-ins, added subjects, and
                dropped subjects — are recorded separately so one irregular
                student never changes the rest of the class timetable.
              </p>
            </div>
          )}

          <div className="mt-auto flex items-center gap-2 border-t border-foreground/30 pt-3">
            <GraduationCap className="h-4 w-4 text-muted-foreground" />
            <span className="font-teletype text-[10px] uppercase text-muted-foreground">
              AY {academicYear} · Registrar archive
            </span>
          </div>
        </article>
      </section>

      <footer className="flex flex-col items-center justify-between gap-2 border-t-2 border-foreground pt-3 font-teletype text-[10px] text-muted-foreground uppercase sm:flex-row">
        <span>Official class timetable · College of Industrial Technology</span>
        <span>
          {viewLabel} · AY {academicYear}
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

function ViewButton({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "border-2 border-foreground px-2 py-1.5 text-center font-teletype text-xs font-bold uppercase transition-all",
        active
          ? "bg-primary text-primary-foreground press-shadow-sm"
          : "bg-card text-foreground hover:bg-secondary",
      )}
    >
      {label}
    </button>
  );
}

function SummaryRow({ label, value }: { label: string; value: number }) {
  return (
    <li className="flex items-center justify-between gap-2 border-b border-dashed border-foreground/20 py-1 last:border-b-0">
      <span className="text-muted-foreground uppercase">{label}</span>
      <strong className="text-foreground">{value}</strong>
    </li>
  );
}
