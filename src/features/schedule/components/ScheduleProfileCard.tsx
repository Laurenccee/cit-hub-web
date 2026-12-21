"use client";

import { Printer } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatUnits, type ClassSection, type ScheduleUserInfo } from "../types";
import { formatSection } from "../utils/schedule-view";

interface ScheduleProfileCardProps {
  userInfo: ScheduleUserInfo;
  academicYear: string;
  viewLabel: string;
  defaultSection: ClassSection | null;
  totalCredits: number;
  subjectCount: number;
  scheduleCount: number;
  facultyClassCount: number;
  totalWeeklyHours: number;
  classSectionCount: number;
  allScheduleCount: number;
  enrollmentCount: number;
  catalogSubjectCount: number;
  onPrint: () => void;
}

const ROLE_LABEL: Record<ScheduleUserInfo["role"], string> = {
  student: "Matriculant Dossier",
  faculty: "Faculty Dossier",
  admin: "Registrar Directorate",
  guest: "Public Reading Room",
};

export default function ScheduleProfileCard({
  userInfo,
  academicYear,
  viewLabel,
  defaultSection,
  totalCredits,
  subjectCount,
  scheduleCount,
  facultyClassCount,
  totalWeeklyHours,
  classSectionCount,
  allScheduleCount,
  enrollmentCount,
  catalogSubjectCount,
  onPrint,
}: ScheduleProfileCardProps) {
  return (
    <>
      <div className="hidden print:block border-b-2 border-black pb-3 text-center font-press-serif">
        <h1 className="font-grotesque text-2xl font-bold uppercase tracking-wider text-black">
          Aklan State University — College of Industrial Technology
        </h1>
        <p className="font-press-serif text-sm italic text-black/80">
          Official Weekly Class Timetable • Academic Year {academicYear}
        </p>
        <div className="mt-2 flex justify-between font-teletype text-xs text-black border-t border-black/40 pt-1 uppercase">
          <span>
            Schedule Dossier: {userInfo.name} ({userInfo.identifier})
          </span>
          <span>{viewLabel}</span>
          <span>
            Printed:{" "}
            {new Date().toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </span>
        </div>
      </div>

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

            <div className="grid grid-cols-2 gap-2 border-t border-dashed border-foreground/30 pt-1.5 sm:grid-cols-4 print:border-black/30">
              {userInfo.role === "student" ? (
                <>
                  <Metric label="Class Cohort">
                    {defaultSection ? formatSection(defaultSection) : "Enrolled"}
                  </Metric>
                  <Metric label="Total Credits">
                    {formatUnits(totalCredits)} Units
                  </Metric>
                  <Metric label="Subjects">{subjectCount} Enrolled</Metric>
                  <Metric label="Class Slots">
                    <span className="font-bold text-primary print:text-black">
                      {scheduleCount} Weekly
                    </span>
                  </Metric>
                </>
              ) : userInfo.role === "faculty" ? (
                <>
                  <Metric label="Instructional Load">
                    {formatUnits(totalCredits)} Units
                  </Metric>
                  <Metric label="Classes Handled">
                    {facultyClassCount} Cohort
                    {facultyClassCount === 1 ? "" : "s"}
                  </Metric>
                  <Metric label="Weekly Slots">
                    {scheduleCount} Slot{scheduleCount === 1 ? "" : "s"}
                  </Metric>
                  <Metric label="Contact Time">
                    <span className="font-bold text-primary print:text-black">
                      {totalWeeklyHours} hrs/wk
                    </span>
                  </Metric>
                </>
              ) : userInfo.role === "admin" ? (
                <>
                  <Metric label="Class Sections">
                    {classSectionCount} Sections
                  </Metric>
                  <Metric label="Total Slots">{allScheduleCount} Slots</Metric>
                  <Metric label="Exceptions">
                    <span className="font-bold text-primary print:text-black">
                      {enrollmentCount} Enrolled
                    </span>
                  </Metric>
                  <Metric label="Subjects">{catalogSubjectCount} Catalog</Metric>
                </>
              ) : (
                <>
                  <Metric label="Access">Public Register</Metric>
                  <Metric label="Term">AY {academicYear}</Metric>
                  <Metric label="Sections">{classSectionCount} Active</Metric>
                  <Metric label="Scheduled Slots">
                    <span className="font-bold text-primary print:text-black">
                      {allScheduleCount} Slots
                    </span>
                  </Metric>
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
                onClick={onPrint}
                className="w-full font-teletype text-xs font-bold uppercase press-shadow-sm"
              >
                <Printer className="h-4 w-4" />
                Print Timetable
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function Metric({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <span className="block font-teletype text-[9px] text-muted-foreground uppercase print:text-black/70">
        {label}
      </span>
      <strong className="block truncate font-teletype text-[9px] text-foreground uppercase print:text-black">
        {children}
      </strong>
    </div>
  );
}
