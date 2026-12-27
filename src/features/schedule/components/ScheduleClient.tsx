"use client";

import { useMemo, useReducer, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { useConfirmDialog } from "@/components/shared/ConfirmDialog";
import { deleteClassSectionAction, deleteSubjectAssignmentAction } from "../action";
import type {
  ClassSchedule,
  ClassSection,
  CourseOption,
  FacultyOption,
  MajorOption,
  ScheduleUserInfo,
  StudentOption,
  StudentSubjectEnrollment,
  Subject,
} from "../types";
import {
  deriveScheduleView,
  formatSection,
  getCohortFilterOptions,
  getDefaultScheduleScope,
  summarizeSchedule,
  type ScheduleViewScope,
} from "../utils/schedule-view";
import {
  scheduleDialogReducer,
  type AssignmentPrefill,
  type ScheduleDialogEntry,
} from "../utils/schedule-dialog-state";
import RegistrarDeskCard from "./RegistrarDeskCard";
import ScheduleDialogs from "./ScheduleDialogs";
import ScheduleProfileCard from "./ScheduleProfileCard";
import ScheduleSummary from "./ScheduleSummary";
import ScheduleTimetable from "./ScheduleTimetable";
import ScheduleViewControls from "./ScheduleViewControls";
import {
  RegistrarDeskCardSkeleton,
  ScheduleProfileCardSkeleton,
  ScheduleSummarySkeleton,
  ScheduleTimetableSkeleton,
  ScheduleViewControlsSkeleton,
} from "./skeletons";

interface ScheduleClientProps {
  userInfo: ScheduleUserInfo;
  isAdmin: boolean;
  academicYear: string;
  printedDate: string;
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
  /** When true, renders loading skeletons instead of real content. */
  isLoading?: boolean;
}

export default function ScheduleClient({
  userInfo,
  isAdmin,
  academicYear,
  printedDate,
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
  isLoading = false,
}: ScheduleClientProps) {
  const router = useRouter();
  const { confirm, dialog: confirmDialog } = useConfirmDialog();
  const [, startTransition] = useTransition();
  const isFaculty = userInfo.role === "faculty";
  const isGuest = userInfo.role === "guest";
  const isAuthenticated = !isGuest;
  const defaultScope = getDefaultScheduleScope(userInfo.role);

  const [viewScope, setViewScope] = useState<ScheduleViewScope>(defaultScope);
  const [selectedFacultyId, setSelectedFacultyId] = useState("");

  const defaultSection = useMemo(
    () => classSections.find((section) => section.id === defaultSectionId) ?? null,
    [classSections, defaultSectionId],
  );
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

  const [activeDialog, dispatchDialog] = useReducer(scheduleDialogReducer, null);

  const cohortOptions = useMemo(
    () =>
      getCohortFilterOptions(classSections, courses, majors, {
        studentCourseId,
        studentMajorId,
        studentYearLevel,
      }),
    [classSections, courses, majors, studentCourseId, studentMajorId, studentYearLevel],
  );
  const {
    courseOptions: studentCourseOptions,
    majorOptions: studentMajorOptions,
    yearOptions: studentYearOptions,
    sectionOptions: studentSectionOptions,
    quickSectionOptions,
    hasMajorsForCourse,
  } = cohortOptions;

  const scheduleView = useMemo(
    () =>
      deriveScheduleView(
        {
          scope: viewScope,
          selectedFacultyId,
          studentCourseId,
          studentMajorId,
          studentYearLevel,
          studentSection,
        },
        classSections,
        personalSchedules,
        allSchedules,
        isAuthenticated,
      ),
    [
      viewScope,
      selectedFacultyId,
      studentCourseId,
      studentMajorId,
      studentYearLevel,
      studentSection,
      classSections,
      personalSchedules,
      allSchedules,
      isAuthenticated,
    ],
  );
  const {
    displayedSchedules,
    selectedSection,
    awaitingCohort,
    awaitingFaculty,
    awaitingPersonal,
  } = scheduleView;

  const scheduleSummary = useMemo(
    () => summarizeSchedule(displayedSchedules),
    [displayedSchedules],
  );
  const totalStudents = useMemo(
    () =>
      classSections.reduce(
        (sum, section) => sum + (section.student_count ?? 0),
        0,
      ),
    [classSections],
  );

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

  const handleRefresh = () => {
    startTransition(() => router.refresh());
  };

  const handlePrint = () => {
    if (typeof window !== "undefined") window.print();
  };

  const handleDeleteAssignment = async (schedule: ClassSchedule) => {
    const label = `${schedule.subjects?.code ?? "this subject"} · ${schedule.day_of_week} ${schedule.start_time.slice(0, 5)}`;
    if (
      !(await confirm({
        title: "Remove schedule slot",
        description: `Remove the ${label} slot?`,
        confirmLabel: "Remove",
      }))
    ) {
      return;
    }

    const result = await deleteSubjectAssignmentAction(schedule.id);
    if (!result.success) {
      toast.error("Could not remove the slot", { description: result.message });
      return;
    }
    toast.success("Schedule slot removed");
    handleRefresh();
  };

  const handleDeleteSection = async (section: ClassSection) => {
    if (
      !(await confirm({
        title: "Delete class section",
        description: `Delete ${formatSection(section)}? Its subject assignments will be removed too.`,
      }))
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

  const openDialog = (dialog: ScheduleDialogEntry) => {
    dispatchDialog({ type: "open", dialog });
  };
  const closeDialog = (kind: ScheduleDialogEntry["kind"]) => {
    dispatchDialog({ type: "close", kind });
  };

  const viewLabel =
    viewScope === "personal"
      ? isGuest
        ? "Public class register"
        : "Personal timetable"
      : viewScope === "students"
        ? selectedSection
          ? formatSection(selectedSection)
          : awaitingCohort
            ? "Choose a cohort"
            : "Student schedules"
        : selectedFacultyId
          ? `${faculty.find((person) => person.id === selectedFacultyId)?.first_name ?? ""} ${faculty.find((person) => person.id === selectedFacultyId)?.last_name ?? ""}`.trim() ||
            "Instructional faculty load"
          : "Choose a faculty member";

  const lockedNotice = awaitingCohort
    ? "Choose course, major, year level, and section to open a class schedule."
    : awaitingFaculty
      ? "Choose a faculty member to open their instructional load."
      : awaitingPersonal
        ? isFaculty || isAdmin
          ? "No instructional load is recorded for you this term. Use the view selector above to browse student or faculty registers."
          : "No class schedule is attached to your record yet. Use the view selector above to browse class timetables."
        : null;

  const scopeOptions: Array<{ value: ScheduleViewScope; label: string }> =
    isAuthenticated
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

  const handleQuickSectionChange = (sectionId: string) => {
    const target = classSections.find((s) => s.id === sectionId);
    if (!target) return;
    setStudentCourseId(target.course_id ?? "");
    setStudentMajorId(target.major_id ?? "");
    setStudentYearLevel(target.year_level);
    setStudentSection(target.section);
  };

  const handleStudentCourseChange = (courseId: string) => {
    setStudentCourseId(courseId);
    setStudentMajorId("");
    const nextYears = getCohortFilterOptions(classSections, courses, majors, {
      studentCourseId: courseId,
      studentMajorId: "",
      studentYearLevel: "",
    }).yearOptions;
    const validYear = nextYears.some((y) => y.value === studentYearLevel)
      ? studentYearLevel
      : nextYears[0]?.value ?? "";
    setStudentYearLevel(validYear);

    const nextSections = getCohortFilterOptions(classSections, courses, majors, {
      studentCourseId: courseId,
      studentMajorId: "",
      studentYearLevel: validYear,
    }).sectionOptions;
    if (!nextSections.some((s) => s.value === studentSection)) {
      setStudentSection(nextSections[0]?.value ?? "");
    }
  };

  const handleStudentMajorChange = (majorId: string) => {
    setStudentMajorId(majorId);
    const nextYears = getCohortFilterOptions(classSections, courses, majors, {
      studentCourseId,
      studentMajorId: majorId,
      studentYearLevel: "",
    }).yearOptions;
    const validYear = nextYears.some((y) => y.value === studentYearLevel)
      ? studentYearLevel
      : nextYears[0]?.value ?? "";
    setStudentYearLevel(validYear);

    const nextSections = getCohortFilterOptions(classSections, courses, majors, {
      studentCourseId,
      studentMajorId: majorId,
      studentYearLevel: validYear,
    }).sectionOptions;
    if (!nextSections.some((s) => s.value === studentSection)) {
      setStudentSection(nextSections[0]?.value ?? "");
    }
  };

  const handleStudentYearChange = (yearLevel: string) => {
    setStudentYearLevel(yearLevel);
    const nextSections = getCohortFilterOptions(classSections, courses, majors, {
      studentCourseId,
      studentMajorId,
      studentYearLevel: yearLevel,
    }).sectionOptions;
    if (!nextSections.some((s) => s.value === studentSection)) {
      setStudentSection(nextSections[0]?.value ?? "");
    }
  };

  const handleJumpToSection = (target: ClassSection) => {
    setViewScope("students");
    setStudentCourseId(target.course_id ?? "");
    setStudentMajorId(target.major_id ?? "");
    setStudentYearLevel(target.year_level);
    setStudentSection(target.section);
  };

  const handleJumpToPersonal = () => {
    clearFilters();
    setViewScope(defaultScope);
  };

  const activeSectionId =
    selectedSection?.id ?? defaultSectionId ?? classSections[0]?.id ?? "";

  const openCreateSubject = () =>
    openDialog({ kind: "subject", subject: null });
  const openCreateSection = () =>
    openDialog({ kind: "section", section: null });
  const openCreateAssignment = (prefill?: AssignmentPrefill) =>
    openDialog({
      kind: "assignment",
      assignment: null,
      prefill: {
        classSectionId: activeSectionId || undefined,
        ...prefill,
      },
    });
  const openCreateEnrollment = () =>
    openDialog({ kind: "enrollment", enrollment: null });

  return (
    <div className="space-y-6 font-press-serif">
      {isLoading ? (
        <>
          <ScheduleProfileCardSkeleton />
          <ScheduleViewControlsSkeleton />
          {isAdmin ? (
            <div className="print:hidden">
              <RegistrarDeskCardSkeleton />
            </div>
          ) : null}
          <ScheduleTimetableSkeleton />
          <ScheduleSummarySkeleton />
        </>
      ) : (
        <>
          <ScheduleProfileCard
            userInfo={userInfo}
            academicYear={academicYear}
            printedDate={printedDate}
            viewLabel={viewLabel}
            defaultSection={defaultSection}
            totalCredits={scheduleSummary.totalCredits}
            subjectCount={scheduleSummary.subjectRows.length}
            scheduleCount={displayedSchedules.length}
            facultyClassCount={scheduleSummary.facultyClassCount}
            totalWeeklyHours={scheduleSummary.totalWeeklyHours}
            classSectionCount={classSections.length}
            allScheduleCount={allSchedules.length}
            enrollmentCount={enrollments.length}
            catalogSubjectCount={subjects.length}
            onPrint={handlePrint}
          />

          <ScheduleViewControls
            viewLabel={viewLabel}
            scheduleCount={displayedSchedules.length}
            subjectCount={scheduleSummary.subjectRows.length}
            classCount={classSections.length}
            hasActiveFilters={hasActiveFilters}
            isAdmin={isAdmin}
            enrollmentCount={enrollments.length}
            viewScope={viewScope}
            scopeOptions={scopeOptions}
            onViewScopeChange={setViewScope}
            showCohortFilters={viewScope === "students"}
            faculty={faculty}
            selectedSectionId={selectedSection?.id ?? ""}
            quickSectionOptions={quickSectionOptions}
            onQuickSectionChange={handleQuickSectionChange}
            studentCourseId={studentCourseId}
            studentMajorId={studentMajorId}
            studentYearLevel={studentYearLevel}
            studentSection={studentSection}
            selectedFacultyId={selectedFacultyId}
            studentCourseOptions={studentCourseOptions}
            studentMajorOptions={studentMajorOptions}
            studentYearOptions={studentYearOptions}
            studentSectionOptions={studentSectionOptions}
            hasMajorsForCourse={hasMajorsForCourse}
            onStudentCourseChange={handleStudentCourseChange}
            onStudentMajorChange={handleStudentMajorChange}
            onStudentYearChange={handleStudentYearChange}
            onStudentSectionChange={setStudentSection}
            onFacultyChange={setSelectedFacultyId}
            onClearFilters={clearFilters}
            onOpenRoster={() => openDialog({ kind: "roster" })}
          />

          {isAdmin ? (
            <div className="print:hidden">
              <RegistrarDeskCard
                classSections={classSections}
                subjects={subjects}
                students={students}
                allSchedules={allSchedules}
                onCreateSection={openCreateSection}
                onCreateSubject={openCreateSubject}
                onCreateAssignment={() => openCreateAssignment()}
                onCreateEnrollment={openCreateEnrollment}
              />
            </div>
          ) : null}

          <ScheduleTimetable
            schedules={displayedSchedules}
            timeSlots={timeSlots}
            viewLabel={viewLabel}
            isAdmin={isAdmin}
            lockedNotice={lockedNotice}
            onSelectSlot={(schedule, conflicts) =>
              openDialog({ kind: "slotDetail", schedule, conflicts })
            }
            onCreateAtSlot={(dayOfWeek, startTime, endTime) =>
              openCreateAssignment({ dayOfWeek, startTime, endTime })
            }
            onDelete={handleDeleteAssignment}
          />

          <ScheduleSummary
            academicYear={academicYear}
            role={userInfo.role}
            userId={userInfo.id}
            viewScope={viewScope}
            viewLabel={viewLabel}
            hasActiveFilters={hasActiveFilters}
            defaultSection={defaultSection}
            selectedSection={selectedSection}
            subjects={subjects}
            classSections={classSections}
            allSchedules={allSchedules}
            displayedSchedules={displayedSchedules}
            enrollments={enrollments}
            subjectRows={scheduleSummary.subjectRows}
            totalCredits={scheduleSummary.totalCredits}
            lectureHours={scheduleSummary.lectureHours}
            labHours={scheduleSummary.labHours}
            totalWeeklyHours={scheduleSummary.totalWeeklyHours}
            totalStudents={totalStudents}
            onJumpToSection={handleJumpToSection}
            onJumpToPersonal={handleJumpToPersonal}
            onEditSubject={(subject) =>
              openDialog({ kind: "subject", subject })
            }
            onEditAssignment={(assignment) =>
              openDialog({ kind: "assignment", assignment })
            }
            onCreateSubject={openCreateSubject}
            onEditSection={(section) =>
              openDialog({ kind: "section", section })
            }
            onDeleteSection={handleDeleteSection}
          />

          <footer className="flex flex-col items-center justify-between gap-2 border-t-2 border-foreground pt-3 font-teletype text-2xs text-muted-foreground uppercase sm:flex-row print:border-black print:text-black">
            <span>Official Class Timetable • College of Industrial Technology</span>
            <span>
              {viewLabel} • Term AY {academicYear}
            </span>
          </footer>

          <ScheduleDialogs
            activeDialog={activeDialog}
            onOpen={openDialog}
            onClose={closeDialog}
            onSuccess={handleRefresh}
            onDeleteAssignment={handleDeleteAssignment}
            isAdmin={isAdmin}
            academicYear={academicYear}
            courses={courses}
            majors={majors}
            faculty={faculty}
            students={students}
            classSections={sectionOptions}
            subjects={subjects}
            enrollments={enrollments}
          />
          {confirmDialog}
        </>
      )}
    </div>
  );
}
