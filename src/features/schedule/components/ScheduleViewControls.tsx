"use client";

import { Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import Combobox from "@/components/shared/forms/Combobox";
import type { FacultyOption } from "../types";
import type { ScheduleViewScope } from "../utils/schedule-view";

interface FilterOption {
  value: string;
  label: string;
}

interface ScheduleViewControlsProps {
  viewLabel: string;
  scheduleCount: number;
  subjectCount: number;
  classCount: number;
  hasActiveFilters: boolean;
  isAdmin: boolean;
  enrollmentCount: number;
  viewScope: ScheduleViewScope;
  scopeOptions: Array<{ value: ScheduleViewScope; label: string }>;
  onViewScopeChange: (scope: ScheduleViewScope) => void;
  showCohortFilters: boolean;
  faculty: FacultyOption[];
  studentCourseId: string;
  studentMajorId: string;
  studentYearLevel: string;
  studentSection: string;
  selectedFacultyId: string;
  studentCourseOptions: FilterOption[];
  studentMajorOptions: FilterOption[];
  studentYearOptions: FilterOption[];
  studentSectionOptions: FilterOption[];
  hasMajorsForCourse: boolean;
  onStudentCourseChange: (courseId: string) => void;
  onStudentMajorChange: (majorId: string) => void;
  onStudentYearChange: (yearLevel: string) => void;
  onStudentSectionChange: (section: string) => void;
  onFacultyChange: (facultyId: string) => void;
  onClearFilters: () => void;
  onOpenRoster: () => void;
}

export default function ScheduleViewControls({
  viewLabel,
  scheduleCount,
  subjectCount,
  classCount,
  hasActiveFilters,
  isAdmin,
  enrollmentCount,
  viewScope,
  scopeOptions,
  onViewScopeChange,
  showCohortFilters,
  faculty,
  studentCourseId,
  studentMajorId,
  studentYearLevel,
  studentSection,
  selectedFacultyId,
  studentCourseOptions,
  studentMajorOptions,
  studentYearOptions,
  studentSectionOptions,
  hasMajorsForCourse,
  onStudentCourseChange,
  onStudentMajorChange,
  onStudentYearChange,
  onStudentSectionChange,
  onFacultyChange,
  onClearFilters,
  onOpenRoster,
}: ScheduleViewControlsProps) {
  return (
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
            {scheduleCount} slot{scheduleCount === 1 ? "" : "s"} · {subjectCount}{" "}
            subject{subjectCount === 1 ? "" : "s"} · {classCount} class
            {classCount === 1 ? "" : "es"}
            {hasActiveFilters ? " · filtered" : ""}
          </p>
        </div>

        {isAdmin ? (
          <Button
            variant="outline"
            size="xs"
            onClick={onOpenRoster}
            className="font-teletype text-[9px] font-bold uppercase"
          >
            <Users className="h-3 w-3" />
            Enrollment Register ({enrollmentCount})
          </Button>
        ) : null}
      </div>

      <div className="flex flex-row items-end gap-2">
        <div className="min-w-[140px] flex-1 space-y-1">
          <FilterLabel htmlFor="view-scope">View schedules for</FilterLabel>
          <Combobox
            id="view-scope"
            value={viewScope}
            onValueChange={(next) => onViewScopeChange(next as ScheduleViewScope)}
            options={scopeOptions}
            searchPlaceholder="Search views…"
            size="sm"
          />
        </div>

        {showCohortFilters ? (
          <>
            <div className="min-w-[140px] flex-1 space-y-1">
              <FilterLabel htmlFor="student-course-filter">Course</FilterLabel>
              <Combobox
                id="student-course-filter"
                value={studentCourseId}
                onValueChange={onStudentCourseChange}
                options={studentCourseOptions}
                searchPlaceholder="Search courses…"
                size="sm"
              />
            </div>

            {hasMajorsForCourse ? (
              <div className="min-w-[140px] flex-1 space-y-1">
                <FilterLabel htmlFor="student-major-filter">Major</FilterLabel>
                <Combobox
                  id="student-major-filter"
                  value={studentMajorId}
                  onValueChange={onStudentMajorChange}
                  options={studentMajorOptions}
                  searchPlaceholder="Search majors…"
                  size="sm"
                />
              </div>
            ) : null}

            <div className="min-w-[140px] flex-1 space-y-1">
              <FilterLabel htmlFor="student-year-filter">Year Level</FilterLabel>
              <Combobox
                id="student-year-filter"
                value={studentYearLevel}
                onValueChange={onStudentYearChange}
                options={studentYearOptions}
                searchPlaceholder="Search year levels…"
                size="sm"
              />
            </div>

            <div className="min-w-[140px] flex-1 space-y-1">
              <FilterLabel htmlFor="student-section-filter">Section</FilterLabel>
              <Combobox
                id="student-section-filter"
                value={studentSection}
                onValueChange={onStudentSectionChange}
                options={studentSectionOptions}
                searchPlaceholder="Search sections…"
                size="sm"
              />
            </div>
          </>
        ) : null}

        {viewScope === "faculty" ? (
          <div className="min-w-[140px] flex-1 space-y-1">
            <FilterLabel htmlFor="faculty-filter">Faculty member</FilterLabel>
            <Combobox
              id="faculty-filter"
              value={selectedFacultyId}
              onValueChange={onFacultyChange}
              options={faculty.map((person) => ({
                value: person.id,
                label: `${person.first_name} ${person.last_name}`,
                hint: person.employee_id
                  ? `EMP #${person.employee_id}`
                  : undefined,
              }))}
              searchPlaceholder="Search faculty…"
              size="sm"
            />
          </div>
        ) : null}

        {hasActiveFilters ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClearFilters}
            className="h-8 shrink-0 font-teletype text-[9px] font-bold whitespace-nowrap uppercase"
          >
            Clear filters
          </Button>
        ) : null}
      </div>
    </section>
  );
}

function FilterLabel({
  htmlFor,
  children,
}: {
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="block font-teletype text-[9px] font-bold tracking-widest text-muted-foreground uppercase"
    >
      {children}
    </label>
  );
}
