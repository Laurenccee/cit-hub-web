"use client";

import { BookOpen, Building, GraduationCap } from "lucide-react";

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
import type {
  ClassSchedule,
  ClassSection,
  StudentSubjectEnrollment,
  Subject,
  ScheduleUserInfo,
} from "../types";
import { formatUnits, subjectTypeShort } from "../types";
import { formatSection } from "../utils/schedule-view";
import type { ScheduleSubjectRow } from "../utils/schedule-view";

interface ScheduleSummaryProps {
  academicYear: string;
  role: ScheduleUserInfo["role"];
  subjects: Subject[];
  classSections: ClassSection[];
  allSchedules: ClassSchedule[];
  enrollments?: StudentSubjectEnrollment[];
  subjectRows: ScheduleSubjectRow[];
  totalCredits: number;
  lectureHours: number;
  labHours: number;
  totalWeeklyHours: number;
  totalStudents: number;
  onEditSubject: (subject: Subject) => void;
  onEditAssignment: (schedule: ClassSchedule) => void;
  onCreateSubject: () => void;
  onEditSection: (section: ClassSection) => void;
  onDeleteSection: (section: ClassSection) => void;
}

export default function ScheduleSummary({
  academicYear,
  role,
  subjects,
  classSections,
  allSchedules,
  enrollments = [],
  subjectRows,
  totalCredits,
  lectureHours,
  labHours,
  totalWeeklyHours,
  totalStudents,
  onEditSubject,
  onEditAssignment,
  onCreateSubject,
  onEditSection,
  onDeleteSection,
}: ScheduleSummaryProps) {
  const isAdmin = role === "admin";
  const isStudent = role === "student";

  return (
    <section className="grid grid-cols-1 gap-6 md:grid-cols-2 print:grid-cols-1 print:gap-4">
      <Card className="border-2 border-foreground bg-card press-shadow print:border-black print:press-shadow-none">
        <CardHeader className="border-b-2 border-foreground pb-3 print:border-black">
          <div className="flex items-center justify-between">
            <span className="font-teletype text-3xs font-bold tracking-wider text-primary uppercase print:text-black">
              Curricular Load
            </span>
            <Badge
              variant="outline"
              size="sm"
              className="font-teletype text-4xs font-bold uppercase print:border-black"
            >
              {subjectRows.length}{" "}
              {subjectRows.length === 1 ? "Subject" : "Subjects"}
            </Badge>
          </div>
          <CardTitle className="font-grotesque text-xl font-bold uppercase text-foreground print:text-black">
            Subject Register
          </CardTitle>
          <CardDescription>
            Official breakdown of lectures, laboratory practicums, and credit
            units.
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
                    <span className="font-teletype text-2xs font-bold tracking-wider text-primary uppercase print:text-black">
                      {row.subject?.code ?? "SUBJ"}
                    </span>
                    <Badge
                      variant="secondary"
                      size="sm"
                      className="font-teletype text-2xs font-bold uppercase"
                    >
                      {formatUnits(row.subject?.units ?? 0)} units
                    </Badge>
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
                    <div className="mt-1 print:hidden">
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

                  <div className="mt-2 space-y-1 border-t border-dashed border-foreground/20 pt-1.5 text-2xs text-muted-foreground print:text-black">
                    {row.slots.map((slot) => (
                      <div
                        key={slot.id}
                        className="flex items-center justify-between gap-2 border-b border-foreground/10 pb-0.5 last:border-b-0"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="border border-foreground/30 px-1 py-px font-teletype text-4xs font-bold uppercase">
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
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>

        <CardFooter className="flex flex-col gap-2 border-t-2 border-foreground pt-3 print:border-black">
          <div className="flex w-full items-center justify-between font-teletype text-2xs font-bold uppercase">
            <span className="text-muted-foreground print:text-black/70">
              Total Accredited Credits
            </span>
            <span className="text-foreground text-sm print:text-black">
              {formatUnits(totalCredits)} UNITS
            </span>
          </div>
          <div className="flex w-full items-center justify-between font-teletype text-3xs text-muted-foreground print:text-black/70">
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

      <Card className="border-2 border-foreground bg-card press-shadow print:border-black print:press-shadow-none">
        <CardHeader className="border-b-2 border-foreground pb-3 print:border-black">
          <div className="flex items-center justify-between">
            <span className="font-teletype text-3xs font-bold tracking-wider text-primary uppercase print:text-black">
              Registrar Record
            </span>
            <Badge
              variant="outline"
              size="sm"
              className="font-teletype text-4xs font-bold uppercase print:border-black"
            >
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
                        <span className="text-2xs text-muted-foreground print:text-black">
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
                          variant="outline"
                          size="xs"
                          onClick={() => onEditSection(section)}
                          className="h-6 font-teletype text-3xs font-bold uppercase"
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="xs"
                          onClick={() => onDeleteSection(section)}
                          className="h-6 font-teletype text-3xs font-bold uppercase"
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
              <div className="border-t-2 border-dashed border-foreground/30 pt-3">
                <p className="font-press-serif text-xs italic leading-relaxed text-muted-foreground print:text-black">
                  ✦ Regular curricular load is automatically mapped from each
                  class section&apos;s published syllabus. Irregular student
                  exceptions — sit-in approvals, added subjects, and dropped
                  subjects — are preserved in the exception register under CIT
                  Academic Folio 18.
                </p>
              </div>

              {isStudent && enrollments.length > 0 ? (
                <div className="space-y-2 border-t-2 border-foreground/30 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="font-teletype text-2xs font-bold tracking-wider text-primary uppercase print:text-black">
                      Your Enrollment Exceptions
                    </span>
                    <Badge variant="outline" size="sm">
                      {enrollments.length}
                    </Badge>
                  </div>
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
                </div>
              ) : null}
            </div>
          )}
        </CardContent>

        <CardFooter className="mt-auto flex items-center justify-between border-t-2 border-foreground pt-3 font-teletype text-3xs text-muted-foreground uppercase print:border-black print:text-black">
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
