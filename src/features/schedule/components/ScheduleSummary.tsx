"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Building,
  Clock,
  GraduationCap,
  Search,
  UserCheck,
  Users,
} from "lucide-react";

import { CardEmptyState } from "@/components/shared/CardEmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type {
  ClassSchedule,
  ClassSection,
  ScheduleUserInfo,
  StudentSubjectEnrollment,
  Subject,
} from "../types";
import { formatUnits, subjectTypeShort } from "../types";
import {
  formatCohortCode,
  formatSection,
  summarizeDailyHours,
  summarizeFacultyLoad,
  toMinutes,
  type DailyCadenceSummary,
  type ScheduleSubjectRow,
  type ScheduleViewScope,
} from "../utils/schedule-view";

interface ScheduleSummaryProps {
  academicYear: string;
  role: ScheduleUserInfo["role"];
  userId?: string;
  viewScope: ScheduleViewScope;
  viewLabel: string;
  hasActiveFilters: boolean;
  defaultSection: ClassSection | null;
  selectedSection: ClassSection | null;
  subjects: Subject[];
  classSections: ClassSection[];
  allSchedules: ClassSchedule[];
  displayedSchedules: ClassSchedule[];
  enrollments?: StudentSubjectEnrollment[];
  subjectRows: ScheduleSubjectRow[];
  totalCredits: number;
  lectureHours: number;
  labHours: number;
  totalWeeklyHours: number;
  totalStudents: number;
  onJumpToSection: (section: ClassSection) => void;
  onJumpToPersonal: () => void;
  onEditSubject: (subject: Subject) => void;
  onEditAssignment: (schedule: ClassSchedule) => void;
  onCreateSubject: () => void;
  onEditSection: (section: ClassSection) => void;
  onDeleteSection: (section: ClassSection) => void;
}

function slotHours(slot: ClassSchedule): number {
  const mins = Math.max(
    0,
    toMinutes(slot.end_time) - toMinutes(slot.start_time),
  );
  return Number((mins / 60).toFixed(1));
}

function slotCohortLabel(slot: ClassSchedule): string {
  return formatCohortCode({
    courseCode: slot.courses?.code,
    majorCode: slot.majors?.code,
    yearLevel: slot.year_level,
    section: slot.section,
  });
}

function slotTeacherName(slot: ClassSchedule): string | null {
  return slot.personnel
    ? `${slot.personnel.first_name} ${slot.personnel.last_name}`
    : null;
}

export default function ScheduleSummary({
  academicYear,
  role,
  userId,
  viewScope,
  viewLabel,
  hasActiveFilters,
  defaultSection,
  selectedSection,
  subjects,
  classSections,
  allSchedules,
  displayedSchedules,
  enrollments = [],
  subjectRows,
  totalCredits,
  lectureHours,
  labHours,
  totalWeeklyHours,
  totalStudents,
  onJumpToSection,
  onJumpToPersonal,
  onEditSubject,
  onEditAssignment,
  onCreateSubject,
  onEditSection,
  onDeleteSection,
}: ScheduleSummaryProps) {
  const isAdmin = role === "admin";
  const isStudent = role === "student";
  const isFaculty = role === "faculty";
  const isFacultyContext = viewScope === "faculty" || (isFaculty && viewScope === "personal");

  const [subjectSearch, setSubjectSearch] = useState("");
  const [sectionSearch, setSectionSearch] = useState("");
  const [onlyMissingInfo, setOnlyMissingInfo] = useState(false);

  const dailyCadence = useMemo(
    () => summarizeDailyHours(displayedSchedules),
    [displayedSchedules],
  );

  const facultyLoad = useMemo(
    () =>
      summarizeFacultyLoad(
        displayedSchedules,
        classSections,
        isFaculty ? userId : undefined,
      ),
    [displayedSchedules, classSections, isFaculty, userId],
  );

  const filteredSubjectRows = useMemo(() => {
    const q = subjectSearch.trim().toLowerCase();
    if (!q) return subjectRows;
    return subjectRows.filter((row) => {
      if (row.subject?.code.toLowerCase().includes(q)) return true;
      if (row.subject?.name.toLowerCase().includes(q)) return true;
      return row.slots.some((slot) => {
        const teacher = slotTeacherName(slot)?.toLowerCase() ?? "";
        const cohort = slotCohortLabel(slot).toLowerCase();
        const room = slot.room?.toLowerCase() ?? "";
        return teacher.includes(q) || cohort.includes(q) || room.includes(q);
      });
    });
  }, [subjectRows, subjectSearch]);

  const filteredSections = useMemo(() => {
    const q = sectionSearch.trim().toLowerCase();
    return classSections.filter((section) => {
      if (onlyMissingInfo) {
        const missing = !section.adviser || (section.subject_count ?? 0) === 0;
        if (!missing) return false;
      }
      if (!q) return true;
      const code = formatSection(section).toLowerCase();
      const adviser = section.adviser
        ? `${section.adviser.first_name} ${section.adviser.last_name}`.toLowerCase()
        : "";
      const courseName = section.courses?.name.toLowerCase() ?? "";
      const majorName = section.majors?.name.toLowerCase() ?? "";
      return (
        code.includes(q) ||
        adviser.includes(q) ||
        courseName.includes(q) ||
        majorName.includes(q)
      );
    });
  }, [classSections, sectionSearch, onlyMissingInfo]);

  const leftEyebrow =
    isStudent && viewScope === "personal"
      ? "Enrolled Study Load"
      : isFacultyContext
        ? "Instructional Load"
        : "Curricular Load";

  const leftTitle =
    isStudent && viewScope === "personal"
      ? "Your Subjects & Instructors"
      : isFacultyContext
        ? "Teaching Load by Subject"
        : "Subject Register";

  const leftDescription =
    isStudent && viewScope === "personal"
      ? "Enrolled lectures, laboratories, assigned instructors, and irregular sit-in slots."
      : isFacultyContext
        ? "Subjects you handle with class sections, weekly contact hours, and rooms."
        : "Official breakdown of lectures, laboratory practicums, instructors, and credit units.";

  const rightHeader = useMemo(() => {
    if (isAdmin) {
      return {
        eyebrow: "Registrar Record",
        badge: `${classSections.length} Sections`,
        title: "Class Section Directory",
        description:
          "Browse cohorts, jump straight into any timetable, and manage advisers.",
      };
    }
    if (isStudent) {
      return {
        eyebrow: "Student Dossier",
        badge: defaultSection ? formatSection(defaultSection) : `AY ${academicYear}`,
        title: "Home Section & Cadence",
        description:
          "Your home class adviser, daily class hours, and irregular enrollment exceptions.",
      };
    }
    if (isFaculty) {
      return {
        eyebrow: "Faculty Dossier",
        badge: `${facultyLoad.handledClasses.length} ${
          facultyLoad.handledClasses.length === 1 ? "Class" : "Classes"
        }`,
        title: "Handled Classes & Advising",
        description:
          "Sections you teach, advised cohorts, and weekly contact-time distribution.",
      };
    }
    if (selectedSection) {
      return {
        eyebrow: "Cohort Dossier",
        badge: formatSection(selectedSection),
        title: "Section Overview & Cadence",
        description:
          "Class adviser, cohort size, and daily lecture/laboratory hour distribution.",
      };
    }
    return {
      eyebrow: "Registrar Record",
      badge: `AY ${academicYear}`,
      title: "Academic Term Summary",
      description:
        "Term statistics and registrar guidelines for published class timetables.",
    };
  }, [
    isAdmin,
    isStudent,
    isFaculty,
    selectedSection,
    classSections.length,
    defaultSection,
    academicYear,
    facultyLoad.handledClasses.length,
  ]);

  return (
    <section className="grid grid-cols-1 gap-6 md:grid-cols-2 print:grid-cols-1 print:gap-4">
      {/* ── LEFT CARD: Subject / Study / Teaching Register ──────────── */}
      <Card className="border-2 border-foreground bg-card press-shadow print:border-black print:press-shadow-none">
        <CardHeader className="border-b-2 border-foreground pb-3 print:border-black">
          <div className="flex items-center justify-between gap-2">
            <span className="font-teletype text-2xs font-bold tracking-wider text-primary uppercase print:text-black">
              {leftEyebrow}
            </span>
            <Badge
              variant="outline"
              size="sm"
              className="font-teletype text-2xs font-bold uppercase print:border-black"
            >
              {subjectRows.length}{" "}
              {subjectRows.length === 1 ? "Subject" : "Subjects"}
            </Badge>
          </div>
          <CardTitle className="font-grotesque text-xl font-bold text-foreground uppercase print:text-black">
            {leftTitle}
          </CardTitle>
          <CardDescription>{leftDescription}</CardDescription>

          {subjectRows.length > 3 ? (
            <div className="relative pt-2 print:hidden">
              <Search className="pointer-events-none absolute top-4.5 left-2.5 size-3.5 text-muted-foreground" />
              <Input
                value={subjectSearch}
                onChange={(e) => setSubjectSearch(e.target.value)}
                placeholder="Filter by subject, instructor, section, or room…"
                aria-label="Filter subjects"
                className="pl-8 text-xs"
              />
            </div>
          ) : null}
        </CardHeader>

        <CardContent className="pt-4">
          {subjectRows.length === 0 ? (
            <CardEmptyState
              icon={<BookOpen className="size-5" />}
              title="No Curricular Load"
              description="No subjects are attached to this view. Choose a class section or faculty member to inspect the weekly syllabus."
            />
          ) : filteredSubjectRows.length === 0 ? (
            <CardEmptyState
              icon={<Search className="size-5" />}
              title="No Matching Subjects"
              description={`Nothing matched "${subjectSearch.trim()}". Clear the search box to restore all ${subjectRows.length} subjects.`}
            />
          ) : (
            <div className="press-scrollbar max-h-96 space-y-2.5 overflow-y-auto pr-1 print:max-h-none print:overflow-visible">
              {filteredSubjectRows.map((row) => {
                const subjectHours = Number(
                  row.slots
                    .reduce((sum, s) => sum + slotHours(s), 0)
                    .toFixed(1),
                );
                const hasAdded = row.slots.some(
                  (s) => s.exceptionType === "added",
                );
                const hasSitIn = row.slots.some(
                  (s) => s.isRetake && s.exceptionType !== "added",
                );

                return (
                  <div
                    key={row.subject?.id ?? row.slots[0]?.subject_id}
                    className="border-2 border-foreground/40 bg-secondary/15 p-2.5 font-teletype text-xs print:border-black"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5 font-bold">
                      <div className="flex items-center gap-1.5">
                        <span className="font-teletype text-2xs font-bold tracking-wider text-primary uppercase print:text-black">
                          {row.subject?.code ?? "SUBJ"}
                        </span>
                        {hasAdded ? (
                          <Badge variant="default" size="sm">
                            ADDED
                          </Badge>
                        ) : hasSitIn ? (
                          <Badge variant="default" size="sm">
                            SIT-IN
                          </Badge>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-2xs font-normal text-muted-foreground">
                          {subjectHours}h/wk
                        </span>
                        <Badge
                          variant="secondary"
                          size="sm"
                          className="font-teletype text-2xs font-bold uppercase"
                        >
                          {formatUnits(row.subject?.units ?? 0)} units
                        </Badge>
                      </div>
                    </div>

                    <div className="mt-0.5 min-w-0">
                      <span
                        className="block truncate font-grotesque text-xs font-bold leading-snug text-foreground print:text-black"
                        title={row.subject?.name ?? "Untitled subject"}
                      >
                        {row.subject?.name ?? "Untitled subject"}
                      </span>
                    </div>

                    {isAdmin && row.subject ? (
                      <div className="mt-1.5 print:hidden">
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => {
                            if (row.subject) onEditSubject(row.subject);
                          }}
                          className="h-5 px-1.5 font-teletype text-2xs font-bold uppercase"
                        >
                          Edit Subject
                        </Button>
                      </div>
                    ) : null}

                    <div className="mt-2 space-y-1.5 border-t border-dashed border-foreground/20 pt-1.5 text-2xs text-muted-foreground print:text-black">
                      {row.slots.map((slot) => {
                        const teacher = slotTeacherName(slot);
                        const cohort = slotCohortLabel(slot);
                        const room = slot.room?.trim() || "Room TBD";
                        const roomMissing = !slot.room?.trim();

                        return (
                          <div
                            key={slot.id}
                            className="flex flex-col gap-0.5 border-b border-foreground/10 pb-1 last:border-b-0 last:pb-0"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="border border-foreground/30 px-1 py-px font-teletype text-2xs font-bold uppercase">
                                  {subjectTypeShort(slot.subject_type)}
                                </span>
                                <span className="font-bold text-foreground">
                                  {slot.day_of_week}{" "}
                                  {slot.start_time.slice(0, 5)}–
                                  {slot.end_time.slice(0, 5)}
                                </span>
                                {isFacultyContext || isAdmin || slot.isRetake ? (
                                  <Badge variant="outline" size="sm">
                                    {cohort}
                                  </Badge>
                                ) : null}
                              </div>

                              <div className="flex shrink-0 items-center gap-1.5">
                                <span
                                  className={cn(
                                    "font-bold print:text-black",
                                    roomMissing
                                      ? "text-warning"
                                      : "text-foreground",
                                  )}
                                >
                                  {room}
                                </span>
                                {isAdmin ? (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="xs"
                                    onClick={() => onEditAssignment(slot)}
                                    className="print:hidden"
                                  >
                                    Edit
                                  </Button>
                                ) : null}
                              </div>
                            </div>

                            {!isFacultyContext ? (
                              <div className="flex items-center justify-between gap-2 font-press-serif text-label italic">
                                <span
                                  className={cn(
                                    "truncate",
                                    !teacher && "text-warning",
                                  )}
                                >
                                  {teacher ?? "Instructor unassigned"}
                                </span>
                                {slot.isRetake ? (
                                  <span className="shrink-0 font-teletype text-2xs not-italic text-primary uppercase">
                                    Host: {cohort}
                                  </span>
                                ) : null}
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>

        <CardFooter className="flex flex-col gap-2 border-t-2 border-foreground pt-3 print:border-black">
          <div className="flex w-full items-center justify-between font-teletype text-2xs font-bold uppercase">
            <span className="text-muted-foreground print:text-black/70">
              Total Accredited Credits
            </span>
            <span className="text-sm text-foreground print:text-black">
              {formatUnits(totalCredits)} UNITS
            </span>
          </div>
          <div className="flex w-full items-center justify-between font-teletype text-2xs text-muted-foreground print:text-black/70">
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
              onClick={onCreateSubject}
              className="w-full font-teletype text-2xs font-bold uppercase print:hidden"
            >
              + Add Subject to Catalog
            </Button>
          ) : null}
        </CardFooter>
      </Card>

      {/* ── RIGHT CARD: Role-Tailored Directory / Dossier ──────────── */}
      <Card className="border-2 border-foreground bg-card press-shadow print:border-black print:press-shadow-none">
        <CardHeader className="border-b-2 border-foreground pb-3 print:border-black">
          <div className="flex items-center justify-between gap-2">
            <span className="font-teletype text-2xs font-bold tracking-wider text-primary uppercase print:text-black">
              {rightHeader.eyebrow}
            </span>
            <Badge
              variant="outline"
              size="sm"
              className="font-teletype text-2xs font-bold uppercase print:border-black"
            >
              {rightHeader.badge}
            </Badge>
          </div>
          <CardTitle className="font-grotesque text-xl font-bold text-foreground uppercase print:text-black">
            {rightHeader.title}
          </CardTitle>
          <CardDescription>{rightHeader.description}</CardDescription>

          {isAdmin && classSections.length > 0 ? (
            <div className="space-y-2 pt-2 print:hidden">
              <div className="relative">
                <Search className="pointer-events-none absolute top-2.5 left-2.5 size-3.5 text-muted-foreground" />
                <Input
                  value={sectionSearch}
                  onChange={(e) => setSectionSearch(e.target.value)}
                  placeholder="Search section (e.g. MT-2A) or adviser…"
                  aria-label="Filter class sections"
                  className="pl-8 text-xs"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <Button
                  type="button"
                  variant={onlyMissingInfo ? "default" : "outline"}
                  size="xs"
                  onClick={() => setOnlyMissingInfo((prev) => !prev)}
                  className="font-teletype text-2xs uppercase"
                >
                  <AlertCircle className="size-3" />
                  {onlyMissingInfo ? "Showing incomplete only" : "Needs adviser / slots"}
                </Button>
                <span className="font-teletype text-2xs text-muted-foreground uppercase">
                  {filteredSections.length} of {classSections.length}
                </span>
              </div>
            </div>
          ) : null}
        </CardHeader>

        <CardContent className="pt-4">
          {isAdmin ? (
            classSections.length === 0 ? (
              <CardEmptyState
                icon={<Building className="size-5" />}
                title="No Class Sections"
                description="No class sections are recorded for this academic year. Create a cohort to begin scheduling."
              />
            ) : filteredSections.length === 0 ? (
              <CardEmptyState
                icon={<Search className="size-5" />}
                title="No Matching Sections"
                description="No class sections match your directory filters."
              />
            ) : (
              <ul className="press-scrollbar max-h-96 space-y-2 overflow-y-auto pr-1 print:max-h-none print:overflow-visible">
                {filteredSections.map((section) => {
                  const isActiveSection = selectedSection?.id === section.id;
                  const missingAdviser = !section.adviser;
                  const emptySubjects = (section.subject_count ?? 0) === 0;

                  return (
                    <li
                      key={section.id}
                      className={cn(
                        "border-2 p-2.5 transition-colors print:border-black",
                        isActiveSection
                          ? "border-primary bg-accent/25"
                          : "border-foreground/40 bg-secondary/15",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 font-teletype text-xs">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <strong className="font-grotesque text-sm font-bold text-foreground uppercase print:text-black">
                              {formatSection(section)}
                            </strong>
                            {isActiveSection ? (
                              <Badge variant="default" size="sm">
                                VIEWING
                              </Badge>
                            ) : null}
                            {emptySubjects ? (
                              <Badge variant="outline" size="sm">
                                NO SLOTS
                              </Badge>
                            ) : null}
                          </div>
                          <span
                            className={cn(
                              "mt-0.5 block truncate text-2xs print:text-black",
                              missingAdviser
                                ? "text-warning"
                                : "text-muted-foreground",
                            )}
                          >
                            {section.adviser
                              ? `Adviser: ${section.adviser.first_name} ${section.adviser.last_name}`
                              : "No adviser assigned"}
                          </span>
                          <span className="mt-1 flex gap-2 text-2xs text-muted-foreground print:text-black">
                            <span>{section.subject_count ?? 0} subjects</span>
                            <span>·</span>
                            <span>{section.student_count ?? 0} students</span>
                          </span>
                        </div>

                        <div className="flex shrink-0 flex-col gap-1 print:hidden">
                          <Button
                            type="button"
                            variant={isActiveSection ? "default" : "outline"}
                            size="xs"
                            onClick={() => onJumpToSection(section)}
                            className="h-6 font-teletype text-2xs font-bold uppercase"
                          >
                            View
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={() => onEditSection(section)}
                            className="h-6 font-teletype text-2xs font-bold uppercase"
                          >
                            Edit
                          </Button>
                          <Button
                            type="button"
                            variant="destructive"
                            size="xs"
                            onClick={() => onDeleteSection(section)}
                            className="h-6 font-teletype text-2xs font-bold uppercase"
                          >
                            Delete
                          </Button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )
          ) : isStudent ? (
            <StudentDossierPanel
              defaultSection={defaultSection}
              hasActiveFilters={hasActiveFilters}
              viewScope={viewScope}
              cadence={dailyCadence}
              enrollments={enrollments}
              onJumpToPersonal={onJumpToPersonal}
            />
          ) : isFaculty ? (
            <FacultyDossierPanel
              facultyLoad={facultyLoad}
              totalWeeklyHours={totalWeeklyHours}
              cadence={dailyCadence}
              viewScope={viewScope}
              onJumpToSection={onJumpToSection}
              onJumpToPersonal={onJumpToPersonal}
            />
          ) : selectedSection ? (
            <GuestCohortPanel
              section={selectedSection}
              cadence={dailyCadence}
              subjectCount={subjectRows.length}
            />
          ) : (
            <div className="space-y-4">
              <ul className="space-y-2 font-teletype text-xs">
                <SummaryRow
                  label="Registered Class Sections"
                  value={classSections.length}
                />
                <SummaryRow
                  label="Weekly Curricular Slots"
                  value={allSchedules.length}
                />
                <SummaryRow
                  label="Subject Catalog Offerings"
                  value={subjects.length}
                />
                <SummaryRow
                  label="Official Student Body"
                  value={totalStudents}
                />
              </ul>
              {displayedSchedules.length > 0 ? (
                <WeeklyCadenceStrip cadence={dailyCadence} title={`Cadence · ${viewLabel}`} />
              ) : (
                <div className="border-t-2 border-dashed border-foreground/30 pt-3">
                  <p className="font-press-serif text-xs italic leading-relaxed text-muted-foreground print:text-black">
                    ✦ Choose a class section or faculty member above to inspect
                    their daily hour cadence, adviser details, and weekly load.
                  </p>
                </div>
              )}
            </div>
          )}
        </CardContent>

        <CardFooter className="mt-auto flex items-center justify-between border-t-2 border-foreground pt-3 font-teletype text-2xs text-muted-foreground uppercase print:border-black print:text-black">
          <span className="flex items-center gap-1.5">
            <GraduationCap className="h-3.5 w-3.5 text-primary print:text-black" />
            <span>AY {academicYear} Official Syllabus</span>
          </span>
          <span>CIT Registrar Archive</span>
        </CardFooter>
      </Card>
    </section>
  );
}

function StudentDossierPanel({
  defaultSection,
  hasActiveFilters,
  viewScope,
  cadence,
  enrollments,
  onJumpToPersonal,
}: {
  defaultSection: ClassSection | null;
  hasActiveFilters: boolean;
  viewScope: ScheduleViewScope;
  cadence: DailyCadenceSummary;
  enrollments: StudentSubjectEnrollment[];
  onJumpToPersonal: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="border-2 border-foreground/40 bg-secondary/20 p-3 print:border-black">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-0.5">
            <span className="font-teletype text-2xs font-bold tracking-wider text-primary uppercase">
              Home Class Section
            </span>
            <h4 className="font-grotesque text-base font-bold text-foreground uppercase">
              {defaultSection ? formatSection(defaultSection) : "Unassigned"}
            </h4>
            <p className="font-press-serif text-xs italic text-muted-foreground">
              {defaultSection?.adviser
                ? `Adviser: ${defaultSection.adviser.first_name} ${defaultSection.adviser.last_name}`
                : "No class adviser recorded"}
            </p>
          </div>
          <div className="text-right font-teletype">
            {defaultSection ? (
              <span className="inline-flex items-center gap-1 border border-foreground/30 bg-card px-2 py-0.5 text-2xs font-bold text-foreground">
                <Users className="size-3 text-primary" />
                {defaultSection.student_count ?? 0} Classmates
              </span>
            ) : null}
          </div>
        </div>

        {(viewScope !== "personal" || hasActiveFilters) ? (
          <div className="mt-2.5 border-t border-dashed border-foreground/30 pt-2 print:hidden">
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={onJumpToPersonal}
              className="w-full font-teletype text-2xs font-bold uppercase"
            >
              Return to My Personal Timetable
            </Button>
          </div>
        ) : null}
      </div>

      <WeeklyCadenceStrip cadence={cadence} title="Weekly Class Cadence" />

      <div className="space-y-2 border-t-2 border-foreground/30 pt-3">
        <div className="flex items-center justify-between">
          <span className="font-teletype text-2xs font-bold tracking-wider text-primary uppercase print:text-black">
            Enrollment Exceptions
          </span>
          <Badge variant="outline" size="sm">
            {enrollments.length}
          </Badge>
        </div>

        {enrollments.length === 0 ? (
          <p className="border border-dashed border-foreground/30 bg-secondary/10 px-3 py-2 font-press-serif text-xs italic text-muted-foreground">
            Regular load — no sit-in, added, or dropped subjects on record.
          </p>
        ) : (
          <ul className="space-y-1.5 font-teletype text-xs">
            {enrollments.map((item) => {
              const isDropped = item.enrollment_type === "dropped";
              const typeLabel =
                item.enrollment_type === "sit_in"
                  ? "SIT-IN"
                  : item.enrollment_type === "added"
                    ? "ADDED"
                    : "DROPPED";
              return (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 border border-foreground/30 bg-secondary/20 px-2.5 py-1.5"
                >
                  <div className="min-w-0">
                    <span className="font-bold text-foreground">
                      {item.subjects?.code ?? "SUBJ"}
                    </span>
                    <span className="ml-1.5 truncate font-press-serif text-xs italic text-muted-foreground">
                      {item.subjects?.name ?? "Subject"}
                    </span>
                  </div>
                  <Badge
                    variant={isDropped ? "destructive" : "default"}
                    size="sm"
                  >
                    {typeLabel}
                  </Badge>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

function FacultyDossierPanel({
  facultyLoad,
  totalWeeklyHours,
  cadence,
  viewScope,
  onJumpToSection,
  onJumpToPersonal,
}: {
  facultyLoad: ReturnType<typeof summarizeFacultyLoad>;
  totalWeeklyHours: number;
  cadence: DailyCadenceSummary;
  viewScope: ScheduleViewScope;
  onJumpToSection: (section: ClassSection) => void;
  onJumpToPersonal: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 font-teletype sm:grid-cols-3">
        <StatTile
          icon={<Users className="size-3.5 text-primary" />}
          label="Students Reached"
          value={String(facultyLoad.totalStudentsReached)}
        />
        <StatTile
          icon={<Clock className="size-3.5 text-primary" />}
          label="Contact Time"
          value={`${totalWeeklyHours}h/wk`}
        />
        <StatTile
          icon={<UserCheck className="size-3.5 text-primary" />}
          label="Advised"
          value={`${facultyLoad.advisedSections.length} ${
            facultyLoad.advisedSections.length === 1 ? "Section" : "Sections"
          }`}
          className="col-span-2 sm:col-span-1"
        />
      </div>

      {viewScope !== "personal" ? (
        <Button
          type="button"
          variant="outline"
          size="xs"
          onClick={onJumpToPersonal}
          className="w-full font-teletype text-2xs font-bold uppercase print:hidden"
        >
          Return to My Teaching Load
        </Button>
      ) : null}

      <div className="space-y-2">
        <span className="block font-teletype text-2xs font-bold tracking-wider text-primary uppercase">
          Handled Class Sections
        </span>

        {facultyLoad.handledClasses.length === 0 ? (
          <p className="border border-dashed border-foreground/30 bg-secondary/10 px-3 py-2 font-press-serif text-xs italic text-muted-foreground">
            No class sections are currently assigned in this view.
          </p>
        ) : (
          <ul className="press-scrollbar max-h-56 space-y-1.5 overflow-y-auto pr-1 print:max-h-none print:overflow-visible">
            {facultyLoad.handledClasses.map((entry) => (
              <li
                key={entry.sectionId}
                className="flex items-center justify-between gap-2 border-2 border-foreground/30 bg-secondary/15 px-2.5 py-2"
              >
                <div className="min-w-0 font-teletype">
                  <strong className="block font-grotesque text-sm font-bold text-foreground uppercase">
                    {entry.label}
                  </strong>
                  <span className="block text-2xs text-muted-foreground">
                    {entry.subjectCount}{" "}
                    {entry.subjectCount === 1 ? "subject" : "subjects"} ·{" "}
                    {entry.weeklyHours}h/wk · {entry.studentCount} students
                  </span>
                </div>
                {entry.section ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => {
                      if (entry.section) onJumpToSection(entry.section);
                    }}
                    className="shrink-0 font-teletype text-2xs font-bold uppercase print:hidden"
                  >
                    Class Grid
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>

      {facultyLoad.advisedSections.length > 0 ? (
        <div className="space-y-1.5 border-t border-dashed border-foreground/30 pt-2.5">
          <span className="block font-teletype text-2xs font-bold tracking-wider text-primary uppercase">
            Class Advisory Assignments
          </span>
          <div className="flex flex-wrap gap-1.5">
            {facultyLoad.advisedSections.map((sec) => (
              <Button
                key={sec.id}
                type="button"
                variant="outline"
                size="xs"
                onClick={() => onJumpToSection(sec)}
                className="font-teletype text-2xs font-bold uppercase"
              >
                {formatSection(sec)} ({sec.student_count ?? 0})
              </Button>
            ))}
          </div>
        </div>
      ) : null}

      <WeeklyCadenceStrip cadence={cadence} title="Weekly Teaching Cadence" />
    </div>
  );
}

function GuestCohortPanel({
  section,
  cadence,
  subjectCount,
}: {
  section: ClassSection;
  cadence: DailyCadenceSummary;
  subjectCount: number;
}) {
  return (
    <div className="space-y-4">
      <div className="border-2 border-foreground/40 bg-secondary/20 p-3 print:border-black">
        <span className="font-teletype text-2xs font-bold tracking-wider text-primary uppercase">
          Selected Cohort
        </span>
        <h4 className="mt-0.5 font-grotesque text-lg font-bold text-foreground uppercase">
          {formatSection(section)}
        </h4>
        <p className="font-press-serif text-xs italic text-muted-foreground">
          {section.adviser
            ? `Class Adviser: ${section.adviser.first_name} ${section.adviser.last_name}`
            : "Class adviser unassigned"}
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2 border-t border-dashed border-foreground/30 pt-2 font-teletype text-2xs text-foreground uppercase">
          <span>{subjectCount} Subjects</span>
          <span>·</span>
          <span>{section.student_count ?? 0} Students</span>
          <span>·</span>
          <span>AY {section.academic_year}</span>
        </div>
      </div>

      <WeeklyCadenceStrip cadence={cadence} title="Cohort Daily Load" />
    </div>
  );
}

function WeeklyCadenceStrip({
  cadence,
  title,
}: {
  cadence: DailyCadenceSummary;
  title: string;
}) {
  return (
    <div className="space-y-2 border-t border-dashed border-foreground/30 pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2 font-teletype text-2xs">
        <span className="font-bold tracking-wider text-primary uppercase">
          {title}
        </span>
        {cadence.earliestStart && cadence.latestEnd ? (
          <span className="text-muted-foreground uppercase">
            Span: {cadence.earliestStart}–{cadence.latestEnd}
          </span>
        ) : null}
      </div>

      <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
        {cadence.days.map((item) => {
          const isBusiest = cadence.busiestDay?.day === item.day;
          return (
            <div
              key={item.day}
              className={cn(
                "border px-2 py-1.5 text-center font-teletype",
                isBusiest
                  ? "border-primary bg-accent/40"
                  : item.slots === 0
                    ? "border-dashed border-foreground/25 bg-transparent opacity-65"
                    : "border-foreground/30 bg-secondary/20",
              )}
            >
              <span className="block text-2xs font-bold text-muted-foreground uppercase">
                {item.label}
              </span>
              <strong
                className={cn(
                  "block text-xs font-bold",
                  isBusiest ? "text-primary" : "text-foreground",
                )}
              >
                {item.hours}h
              </strong>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 font-teletype text-2xs text-muted-foreground uppercase">
        <span>
          Busiest:{" "}
          <strong className="text-foreground">
            {cadence.busiestDay
              ? `${cadence.busiestDay.label} (${cadence.busiestDay.hours}h)`
              : "None"}
          </strong>
        </span>
        <span>
          Free days: <strong className="text-foreground">{cadence.freeDays}</strong>
        </span>
      </div>
    </div>
  );
}

function StatTile({
  icon,
  label,
  value,
  className,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "border border-foreground/30 bg-secondary/20 px-2.5 py-2",
        className,
      )}
    >
      <div className="flex items-center gap-1.5">
        {icon}
        <span className="truncate font-teletype text-2xs text-muted-foreground uppercase">
          {label}
        </span>
      </div>
      <strong className="mt-0.5 block font-grotesque text-sm font-bold text-foreground">
        {value}
      </strong>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: number }) {
  return (
    <li className="flex items-center justify-between gap-2 border-b border-dashed border-foreground/20 py-1.5 last:border-b-0 print:border-black/30">
      <span className="text-muted-foreground uppercase print:text-black/70">
        {label}
      </span>
      <strong className="font-grotesque text-sm font-bold text-foreground print:text-black">
        {value}
      </strong>
    </li>
  );
}
