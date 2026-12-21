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
  selectedSectionId: string;
  quickSectionOptions: FilterOption[];
  onQuickSectionChange: (sectionId: string) => void;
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
  selectedSectionId,
  quickSectionOptions,
  onQuickSectionChange,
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
          <span className="bg-foreground px-2 py-0.5 font-teletype text-2xs font-bold tracking-wider text-background uppercase">
            Timetable Desk
          </span>
          <h3 className="mt-1 font-grotesque text-base font-bold tracking-tight text-foreground uppercase sm:text-lg">
            {viewLabel}
          </h3>
          <p className="mt-0.5 font-teletype text-2xs tracking-wide text-muted-foreground uppercase">
            {scheduleCount} slot{scheduleCount === 1 ? "" : "s"} · {subjectCount}{" "}
            subject{subjectCount === 1 ? "" : "s"} · {classCount} class
            {classCount === 1 ? "" : "es"}
            {hasActiveFilters ? " · filtered" : ""}
          </p>
        </div>

        {isAdmin ? (
          <Button
            variant="outline"
            size="sm"
            onClick={onOpenRoster}
            className="font-teletype text-2xs font-bold uppercase"
          >
            <Users className="h-3.5 w-3.5" />
            Enrollment Register ({enrollmentCount})
          </Button>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end">
        <div className="min-w-36 space-y-1 lg:flex-1">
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
            {quickSectionOptions.length > 0 ? (
              <div className="min-w-48 space-y-1 sm:col-span-2 lg:flex-[1.4]">
                <FilterLabel htmlFor="quick-section-filter">
                  Quick Pick Section
                </FilterLabel>
                <Combobox
                  id="quick-section-filter"
                  value={selectedSectionId}
                  onValueChange={onQuickSectionChange}
                  options={quickSectionOptions}
                  placeholder="Jump to class section…"
                  searchPlaceholder="Search class sections…"
                  size="sm"
                />
              </div>
            ) : null}

            <div className="min-w-36 space-y-1 lg:flex-1">
              <FilterLabel htmlFor="student-course-filter">Course</FilterLabel>
              <Combobox
                id="student-course-filter"
                value={studentCourseId}
                onValueChange={onStudentCourseChange}
                options={studentCourseOptions}
                placeholder="Select course…"
                searchPlaceholder="Search courses…"
                size="sm"
              />
            </div>

            {hasMajorsForCourse ? (
              <div className="min-w-36 space-y-1 lg:flex-1">
                <FilterLabel htmlFor="student-major-filter">Major</FilterLabel>
                <Combobox
                  id="student-major-filter"
                  value={studentMajorId}
                  onValueChange={onStudentMajorChange}
                  options={studentMajorOptions}
                  placeholder="Select major…"
                  searchPlaceholder="Search majors…"
                  size="sm"
                />
              </div>
            ) : null}

            <div className="min-w-32 space-y-1 lg:flex-1">
              <FilterLabel htmlFor="student-year-filter">Year Level</FilterLabel>
              <Combobox
                id="student-year-filter"
                value={studentYearLevel}
                onValueChange={onStudentYearChange}
                options={studentYearOptions}
                placeholder="Select year…"
                searchPlaceholder="Search year levels…"
                size="sm"
              />
            </div>

            <div className="min-w-28 space-y-1 lg:flex-1">
              <FilterLabel htmlFor="student-section-filter">Section</FilterLabel>
              <Combobox
                id="student-section-filter"
                value={studentSection}
                onValueChange={onStudentSectionChange}
                options={studentSectionOptions}
                placeholder="Select section…"
                searchPlaceholder="Search sections…"
                size="sm"
              />
            </div>
          </>
        ) : null}

        {viewScope === "faculty" ? (
          <div className="min-w-44 space-y-1 sm:col-span-2 lg:flex-[1.5]">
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
              placeholder="Select faculty…"
              searchPlaceholder="Search faculty…"
              size="sm"
            />
          </div>
        ) : null}

        {hasActiveFilters ? (
          <div className="flex items-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClearFilters}
              className="h-8 w-full shrink-0 font-teletype text-2xs font-bold whitespace-nowrap uppercase sm:w-auto"
            >
              Clear filters
            </Button>
          </div>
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
      className="block font-teletype text-2xs font-bold tracking-widest text-muted-foreground uppercase"
    >
      {children}
    </label>
  );
}
