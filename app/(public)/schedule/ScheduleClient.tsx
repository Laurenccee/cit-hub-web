"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ClassSchedule, Subject } from "@/features/schedule/types";
import type { StudentUserInfo } from "./page";

const ALL_DAYS = [
  { value: "MON", label: "MONDAY", short: "MON" },
  { value: "TUE", label: "TUESDAY", short: "TUE" },
  { value: "WED", label: "WEDNESDAY", short: "WED" },
  { value: "THU", label: "THURSDAY", short: "THU" },
  { value: "FRI", label: "FRIDAY", short: "FRI" },
] as const;

type DayFilter = "ALL" | "MON" | "TUE" | "WED" | "THU" | "FRI" | "SAT";

interface ScheduleClientProps {
  scheduleMap: Record<string, ClassSchedule | null>;
  timeSlots: string[];
  subjects: Subject[];
  userInfo: StudentUserInfo;
  academicYear: string;
  hasDbSchedules: boolean;
}

export default function ScheduleClient({
  scheduleMap,
  subjects,
  userInfo,
  academicYear,
  hasDbSchedules,
}: ScheduleClientProps) {
  const [selectedDay, setSelectedDay] = useState<DayFilter>("ALL");
  const [activeSheet, setActiveSheet] = useState<number>(1);
  const [attendanceCount, setAttendanceCount] = useState<number>(128);

  const displayedDays =
    selectedDay === "ALL" || selectedDay === "SAT"
      ? ALL_DAYS
      : ALL_DAYS.filter((d) => d.value === selectedDay);

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const handleAttendanceStamp = () => {
    setAttendanceCount((prev) => prev + 1);
    toast.success("Hollerith Card Stamped Successfully", {
      description: `Gate 3 Terminal recorded clock-in. Quorum updated to ${attendanceCount + 1} / 140 HRS.`,
    });
  };

  const handleDownloadSyllabus = () => {
    toast.success("Curriculum Dispatch Transmitted", {
      description: "Syllabi for Michaelmas Term 1964 archived for printing.",
    });
  };

  return (
    <div className="space-y-8 font-press-serif">
      {/* ── MATRICULANT ENROLLMENT DOSSIER & CONTROLS STRIP ───────────────── */}
      <section
        className="border-2 border-foreground bg-card p-4 sm:p-6 press-shadow-heavy"
        data-purpose="matriculant-summary-panel"
      >
        <div className="flex flex-col lg:flex-row justify-between gap-6">
          {/* Left: Student Particulars Dossier */}
          <div className="flex-1 space-y-2 border-b lg:border-b-0 lg:border-r border-foreground/30 lg:pr-6 pb-4 lg:pb-0">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="bg-primary text-primary-foreground text-xs font-teletype font-bold px-2 py-0.5 uppercase tracking-wider">
                {userInfo.role === "faculty"
                  ? "Faculty Professorial Dossier"
                  : userInfo.role === "admin"
                    ? "Registrar Curricular Overview"
                    : "Matriculant Enrollment Dossier"}
              </span>
              <span className="text-xs font-teletype font-bold text-foreground">
                Hollerith Card Status:{" "}
                <span className="text-emerald-700 dark:text-emerald-400 font-black">
                  ● Validated / Audited
                </span>
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-x-3 pt-1">
              <h2 className="text-2xl sm:text-3xl font-grotesque font-bold text-foreground tracking-tight uppercase">
                {userInfo.name}
              </h2>
              <div className="border-2 border-foreground px-2 py-0.5 bg-secondary font-teletype font-bold text-xs tracking-wider text-primary">
                {userInfo.studentId}
              </div>
            </div>

            <p className="font-press-serif italic text-xs sm:text-sm text-muted-foreground leading-snug">
              Candidate for {userInfo.course}
              {userInfo.major ? ` (Major in ${userInfo.major})` : ""}. Under direct
              jurisdiction of the Academic Presidium.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-xs font-teletype uppercase border-t border-dashed border-foreground/30">
              <div>
                <span className="text-muted-foreground block text-[10px]">Class Standing</span>
                <strong className="text-foreground">{userInfo.standing}</strong>
              </div>
              <div>
                <span className="text-muted-foreground block text-[10px]">Hollerith Punch UID</span>
                <strong className="text-foreground">UID: {userInfo.rfidUid ?? "17884224"}</strong>
              </div>
              <div>
                <span className="text-muted-foreground block text-[10px]">Academic Advisor</span>
                <strong className="text-foreground">{userInfo.advisor}</strong>
              </div>
              <div>
                <span className="text-muted-foreground block text-[10px]">Registered Load</span>
                <strong className="text-primary font-bold">{userInfo.registeredLoad}</strong>
              </div>
            </div>
          </div>

          {/* Right: Dispatch Controls & Printing Actions */}
          <div className="lg:w-80 flex flex-col justify-between space-y-3 font-teletype text-xs">
            <div>
              <div className="text-[10px] uppercase font-bold text-muted-foreground mb-1 flex items-center justify-between">
                <span>Term Selection</span>
                <span className="text-primary">Official Record</span>
              </div>
              <div className="border-2 border-foreground bg-secondary/50 p-2 text-center font-bold text-foreground press-shadow-sm">
                AY {academicYear} Michaelmas Term (Oct–Jan)
              </div>
            </div>

            <div className="space-y-1.5">
              <Button
                variant="default"
                size="default"
                className="w-full font-teletype font-bold uppercase tracking-wider text-xs flex items-center justify-center gap-2 press-shadow-sm"
                onClick={handlePrint}
              >
                <span>⎙ Print Official Hollerith Schedule</span>
              </Button>

              <div className="grid grid-cols-2 gap-2 text-2xs font-bold font-teletype">
                <Button
                  variant="outline"
                  size="sm"
                  className="uppercase text-2xs"
                  onClick={handleDownloadSyllabus}
                >
                  Examine Syllabi
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="uppercase text-2xs text-primary"
                  onClick={() => toast.info("Curriculum term locked by registrar seal.")}
                >
                  Change Term
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Day Jump Bar */}
        <div className="mt-4 pt-3 border-t-2 border-foreground flex flex-wrap items-center justify-between gap-2 text-xs font-teletype">
          <div className="flex items-center space-x-1 sm:space-x-2 flex-wrap gap-y-1">
            <span className="font-bold text-muted-foreground mr-1 text-2xs uppercase">
              DAY FILTER:
            </span>
            {(
              [
                { value: "ALL", label: "ALL DAYS (MON–FRI)" },
                { value: "MON", label: "MON" },
                { value: "TUE", label: "TUE" },
                { value: "WED", label: "WED" },
                { value: "THU", label: "THU" },
                { value: "FRI", label: "FRI" },
              ] as const
            ).map((day) => {
              const isSelected = selectedDay === day.value;
              return (
                <Button
                  key={day.value}
                  variant={isSelected ? "default" : "outline"}
                  size="xs"
                  className="font-teletype"
                  onClick={() => setSelectedDay(day.value)}
                >
                  {day.label}
                </Button>
              );
            })}
            <Button
              variant={selectedDay === "SAT" ? "default" : "outline"}
              size="xs"
              className={cn(
                "italic font-teletype",
                selectedDay !== "SAT" && "text-muted-foreground border-foreground/50",
              )}
              onClick={() => setSelectedDay(selectedDay === "SAT" ? "ALL" : "SAT")}
            >
              Sat Colloquia
            </Button>
          </div>
          <div className="text-2xs text-muted-foreground font-teletype">
            TIME BASE: <strong className="text-foreground">8:00 AM – 17:00 HRS (Eastern Meridian)</strong>
          </div>
        </div>
      </section>

      {/* ── TIMETABLE MATRIX SECTION ───────────────────────────────────────── */}
      <section
        className="border-4 border-foreground bg-card press-shadow-heavy overflow-hidden"
        data-purpose="weekly-curriculum-matrix"
      >
        {/* Section Header */}
        <div className="bg-foreground text-background px-4 py-2.5 flex flex-wrap items-center justify-between border-b-2 border-foreground">
          <div className="flex items-center space-x-3">
            <span className="text-primary font-grotesque text-lg sm:text-xl font-bold tracking-wider uppercase">
              Table I.
            </span>
            <span className="font-grotesque text-base sm:text-lg tracking-wider uppercase">
              Synoptic Weekly Lecture &amp; Practicum Master Schedule
            </span>
          </div>
          <span className="font-teletype text-xs text-background/70">
            Campus Clock Code: 64-MK-12
          </span>
        </div>

        {/* Schedule Table with 1964 Broadsheet Aesthetic */}
        <div className="overflow-x-auto">
          <table
            className="w-full border-collapse text-left font-press-serif"
            id="academic-timetable-grid"
          >
            <thead>
              <tr className="bg-secondary text-foreground border-b-4 border-foreground font-grotesque tracking-wider text-xs sm:text-sm uppercase text-center font-bold">
                <th
                  className="py-2.5 px-3 border-r-2 border-foreground w-28 shrink-0"
                  scope="col"
                >
                  Hours / Slug
                </th>
                {displayedDays.map((day) => (
                  <th
                    key={day.value}
                    className="py-2.5 px-3 border-r-2 last:border-r-0 border-foreground w-[18%]"
                    scope="col"
                  >
                    {day.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-foreground text-xs">
              {/* Row 1: 08:00 - 09:00 */}
              <tr className="border-b border-foreground">
                <td className="p-2 border-r-2 border-foreground font-teletype font-bold text-center bg-secondary/80 text-foreground">
                  08:00 – 09:00
                  <span className="block text-[10px] text-muted-foreground font-normal">
                    PERIOD I
                  </span>
                </td>

                {/* Mon */}
                {isDayVisible(selectedDay, "MON") && (
                  <ScheduleCellBlock
                    code="AT-101"
                    flag="CORE"
                    badge="REQUIRED"
                    title="Thermodynamics & Machine Tooling"
                    instructor="Prof. H. Vance"
                    room="Vulcan Foundry Rm 102"
                    hours="08:00–09:30"
                    dbSchedule={scheduleMap["MON|08:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}

                {/* Tue */}
                {isDayVisible(selectedDay, "TUE") && (
                  <EmptyBenchCell
                    label="— Open Machine Bench —"
                    dbSchedule={scheduleMap["TUE|08:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}

                {/* Wed */}
                {isDayVisible(selectedDay, "WED") && (
                  <ScheduleCellBlock
                    code="AT-101"
                    flag="CORE"
                    badge="REQUIRED"
                    title="Thermodynamics & Machine Tooling"
                    instructor="Prof. H. Vance"
                    room="Vulcan Foundry Rm 102"
                    hours="08:00–09:30"
                    dbSchedule={scheduleMap["WED|08:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}

                {/* Thu */}
                {isDayVisible(selectedDay, "THU") && (
                  <EmptyBenchCell
                    label="— Open Machine Bench —"
                    dbSchedule={scheduleMap["THU|08:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}

                {/* Fri */}
                {isDayVisible(selectedDay, "FRI") && (
                  <ScheduleCellBlock
                    code="AT-101"
                    flag="CORE"
                    badge="REQUIRED"
                    title="Thermodynamics & Machine Tooling"
                    instructor="Prof. H. Vance"
                    room="Vulcan Foundry Rm 102"
                    hours="08:00–09:30"
                    dbSchedule={scheduleMap["FRI|08:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}
              </tr>

              {/* Row 2: 09:00 - 10:00 */}
              <tr className="border-b border-foreground">
                <td className="p-2 border-r-2 border-foreground font-teletype font-bold text-center bg-secondary/80 text-foreground">
                  09:00 – 10:00
                  <span className="block text-[10px] text-muted-foreground font-normal">
                    PERIOD II
                  </span>
                </td>

                {/* Mon */}
                {isDayVisible(selectedDay, "MON") && (
                  <EmptyBenchCell
                    label="— Recitation & Calculus Prep —"
                    dbSchedule={scheduleMap["MON|09:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}

                {/* Tue */}
                {isDayVisible(selectedDay, "TUE") && (
                  <ScheduleCellBlock
                    code="MATH-104"
                    badge="SENATE APPROVED"
                    title="Calculus & Slide Rule Comp."
                    instructor="Dr. Arthur J. Pendleton"
                    room="Turing Hall Lab 201"
                    hours="09:00–10:30"
                    border="border-l-foreground"
                    dbSchedule={scheduleMap["TUE|09:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}

                {/* Wed */}
                {isDayVisible(selectedDay, "WED") && (
                  <EmptyBenchCell
                    label="— Recitation & Calculus Prep —"
                    dbSchedule={scheduleMap["WED|09:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}

                {/* Thu */}
                {isDayVisible(selectedDay, "THU") && (
                  <ScheduleCellBlock
                    code="MATH-104"
                    badge="SENATE APPROVED"
                    title="Calculus & Slide Rule Comp."
                    instructor="Dr. Arthur J. Pendleton"
                    room="Turing Hall Lab 201"
                    hours="09:00–10:30"
                    border="border-l-foreground"
                    dbSchedule={scheduleMap["THU|09:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}

                {/* Fri */}
                {isDayVisible(selectedDay, "FRI") && (
                  <EmptyBenchCell
                    label="— Independent Problem Sets —"
                    dbSchedule={scheduleMap["FRI|09:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}
              </tr>

              {/* Row 3: 10:00 - 11:00 */}
              <tr className="border-b border-foreground">
                <td className="p-2 border-r-2 border-foreground font-teletype font-bold text-center bg-secondary/80 text-foreground">
                  10:00 – 11:00
                  <span className="block text-[10px] text-muted-foreground font-normal">
                    PERIOD III
                  </span>
                </td>

                {/* Mon */}
                {isDayVisible(selectedDay, "MON") && (
                  <ScheduleCellBlock
                    code="ELX-110"
                    badge="LEC + DEMO"
                    title="Vacuum Tube Circuitry & Power"
                    instructor="Dr. Alistair Keith"
                    room="Ampere Memorial Annex"
                    hours="10:00–11:30"
                    border="border-l-foreground"
                    dbSchedule={scheduleMap["MON|10:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}

                {/* Tue */}
                {isDayVisible(selectedDay, "TUE") && (
                  <ScheduleCellBlock
                    code="ARDT-102"
                    badge="DRAFTING"
                    title="Engineering Linework & Projection"
                    instructor="Arch. R. Tejada"
                    room="Keithston Suite 4B"
                    hours="10:30–12:00"
                    border="border-l-foreground"
                    dbSchedule={scheduleMap["TUE|10:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}

                {/* Wed */}
                {isDayVisible(selectedDay, "WED") && (
                  <ScheduleCellBlock
                    code="ELX-110"
                    badge="LEC + DEMO"
                    title="Vacuum Tube Circuitry & Power"
                    instructor="Dr. Alistair Keith"
                    room="Ampere Memorial Annex"
                    hours="10:00–11:30"
                    border="border-l-foreground"
                    dbSchedule={scheduleMap["WED|10:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}

                {/* Thu */}
                {isDayVisible(selectedDay, "THU") && (
                  <ScheduleCellBlock
                    code="ARDT-102"
                    badge="DRAFTING"
                    title="Engineering Linework & Projection"
                    instructor="Arch. R. Tejada"
                    room="Keithston Suite 4B"
                    hours="10:30–12:00"
                    border="border-l-foreground"
                    dbSchedule={scheduleMap["THU|10:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}

                {/* Fri */}
                {isDayVisible(selectedDay, "FRI") && (
                  <EmptyBenchCell
                    label="— Old Quad Library Reading —"
                    dbSchedule={scheduleMap["FRI|10:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}
              </tr>

              {/* Row 4: 11:00 - 12:00 */}
              <tr className="border-b border-foreground">
                <td className="p-2 border-r-2 border-foreground font-teletype font-bold text-center bg-secondary/80 text-foreground">
                  11:00 – 12:00
                  <span className="block text-[10px] text-muted-foreground font-normal">
                    PERIOD IV
                  </span>
                </td>

                {isDayVisible(selectedDay, "MON") && (
                  <EmptyBenchCell
                    label="— Electronics Bench Cleanup —"
                    dbSchedule={scheduleMap["MON|11:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}
                {isDayVisible(selectedDay, "TUE") && (
                  <EmptyBenchCell
                    label="— Drawing Board Drafting Hour —"
                    dbSchedule={scheduleMap["TUE|11:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}
                {isDayVisible(selectedDay, "WED") && (
                  <EmptyBenchCell
                    label="— Electronics Bench Cleanup —"
                    dbSchedule={scheduleMap["WED|11:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}
                {isDayVisible(selectedDay, "THU") && (
                  <EmptyBenchCell
                    label="— Drawing Board Drafting Hour —"
                    dbSchedule={scheduleMap["THU|11:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}
                {isDayVisible(selectedDay, "FRI") && (
                  <EmptyBenchCell
                    label="Tool Calibration Drill"
                    dbSchedule={scheduleMap["FRI|11:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}
              </tr>

              {/* Row 5: 12:00 - 13:00 MIDDAY SENATE RECESS BANNER */}
              <tr className="bg-foreground text-background border-y-2 border-foreground">
                <td className="p-2 border-r-2 border-background/25 font-teletype font-bold text-center bg-foreground text-primary-foreground">
                  12:00 – 13:00
                  <span className="block text-[9px] text-background/70 font-normal">
                    NOON RECESS
                  </span>
                </td>
                <td
                  colSpan={displayedDays.length}
                  className="py-3 px-4 text-center font-grotesque tracking-widest text-xs sm:text-sm uppercase text-background font-bold"
                >
                  ✦ MIDDAY SENATE RECESS &amp; CENTRAL COMMONS DINING • TELETYPE SILENCE RATIFIED ✦
                </td>
              </tr>

              {/* Row 6: 13:00 - 14:00 */}
              <tr className="border-b border-foreground">
                <td className="p-2 border-r-2 border-foreground font-teletype font-bold text-center bg-secondary/80 text-foreground">
                  13:00 – 14:00
                  <span className="block text-[10px] text-muted-foreground font-normal">
                    PERIOD V
                  </span>
                </td>

                {/* Mon */}
                {isDayVisible(selectedDay, "MON") && (
                  <ScheduleCellBlock
                    code="AT-101L"
                    flag="2-HR LAB"
                    badge="PRACTICUM"
                    title="Kinodynamic Chassis Bench Lab"
                    instructor="Machine Shop Technicians & Staff"
                    room="Machine Shop Gate 3"
                    hours="13:00–15:00"
                    dbSchedule={scheduleMap["MON|13:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}

                {/* Tue */}
                {isDayVisible(selectedDay, "TUE") && (
                  <ScheduleCellBlock
                    code="CYBER-102"
                    badge="HOLLERITH PUNCH"
                    title="Algorithmic Punch-Card Logic"
                    instructor="Prof. Sarah Sterling, D.Sc."
                    room="Turing Hall Lab 302"
                    hours="13:00–14:30"
                    border="border-l-foreground"
                    dbSchedule={scheduleMap["TUE|13:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}

                {/* Wed */}
                {isDayVisible(selectedDay, "WED") && (
                  <ScheduleCellBlock
                    code="AT-101L"
                    flag="2-HR LAB"
                    badge="PRACTICUM"
                    title="Kinodynamic Chassis Bench Lab"
                    instructor="Machine Shop Technicians & Staff"
                    room="Machine Shop Gate 3"
                    hours="13:00–15:00"
                    dbSchedule={scheduleMap["WED|13:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}

                {/* Thu */}
                {isDayVisible(selectedDay, "THU") && (
                  <ScheduleCellBlock
                    code="CYBER-102"
                    badge="HOLLERITH PUNCH"
                    title="Algorithmic Punch-Card Logic"
                    instructor="Prof. Sarah Sterling, D.Sc."
                    room="Turing Hall Lab 302"
                    hours="13:00–14:30"
                    border="border-l-foreground"
                    dbSchedule={scheduleMap["THU|13:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}

                {/* Fri */}
                {isDayVisible(selectedDay, "FRI") && (
                  <EmptyBenchCell
                    label="Individual Bench Assembly"
                    dbSchedule={scheduleMap["FRI|13:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}
              </tr>

              {/* Row 7: 14:00 - 15:00 */}
              <tr className="border-b border-foreground">
                <td className="p-2 border-r-2 border-foreground font-teletype font-bold text-center bg-secondary/80 text-foreground">
                  14:00 – 15:00
                  <span className="block text-[10px] text-muted-foreground font-normal">
                    PERIOD VI
                  </span>
                </td>

                {isDayVisible(selectedDay, "MON") && (
                  <EmptyBenchCell
                    label="— Chassis Dyno Rig Inspection —"
                    dbSchedule={scheduleMap["MON|14:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}
                {isDayVisible(selectedDay, "TUE") && (
                  <EmptyBenchCell
                    label="— Punch Card Verification —"
                    dbSchedule={scheduleMap["TUE|14:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}
                {isDayVisible(selectedDay, "WED") && (
                  <EmptyBenchCell
                    label="— Chassis Dyno Rig Inspection —"
                    dbSchedule={scheduleMap["WED|14:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}
                {isDayVisible(selectedDay, "THU") && (
                  <EmptyBenchCell
                    label="— Punch Card Verification —"
                    dbSchedule={scheduleMap["THU|14:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}
                {isDayVisible(selectedDay, "FRI") && (
                  <EmptyBenchCell
                    label="Curricular Review Session"
                    dbSchedule={scheduleMap["FRI|14:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}
              </tr>

              {/* Row 8: 15:00 - 16:00 */}
              <tr className="border-b border-foreground">
                <td className="p-2 border-r-2 border-foreground font-teletype font-bold text-center bg-secondary/80 text-foreground">
                  15:00 – 16:00
                  <span className="block text-[10px] text-muted-foreground font-normal">
                    PERIOD VII
                  </span>
                </td>

                {/* Mon */}
                {isDayVisible(selectedDay, "MON") && (
                  <ScheduleCellBlock
                    code="PHYS-105"
                    badge="LEC HALL"
                    title="Industrial Metallurgy & Mechanics"
                    instructor="Dr. Margaret H. Shaw"
                    room="Founders Hall Aud."
                    hours="15:00–16:30"
                    border="border-l-foreground"
                    dbSchedule={scheduleMap["MON|15:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}

                {/* Tue */}
                {isDayVisible(selectedDay, "TUE") && (
                  <EmptyBenchCell
                    label="— Open Study & Drafting —"
                    dbSchedule={scheduleMap["TUE|15:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}

                {/* Wed */}
                {isDayVisible(selectedDay, "WED") && (
                  <ScheduleCellBlock
                    code="SENATE MANDATE"
                    badge="ALL-COLLEGIATE"
                    title="Pioneer Guild Conclave & Assembly"
                    instructor="Senate Presidium & Chancellor"
                    room="Founders Quadrangle"
                    hours="15:00–17:00"
                    highlight
                    dbSchedule={scheduleMap["WED|15:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}

                {/* Thu */}
                {isDayVisible(selectedDay, "THU") && (
                  <ScheduleCellBlock
                    code="OFFICE HR"
                    badge="CONSULTATION"
                    title="Tutorial & Academic Advisement"
                    instructor="Prof. S. Sterling, D.Sc."
                    room="Turing Hall Rm 302"
                    hours="15:30–17:00"
                    border="border-l-foreground"
                    dbSchedule={scheduleMap["THU|15:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}

                {/* Fri */}
                {isDayVisible(selectedDay, "FRI") && (
                  <ScheduleCellBlock
                    code="PHYS-105"
                    badge="LEC HALL"
                    title="Industrial Metallurgy & Mechanics"
                    instructor="Dr. Margaret H. Shaw"
                    room="Founders Hall Aud."
                    hours="15:00–16:30"
                    border="border-l-foreground"
                    dbSchedule={scheduleMap["FRI|15:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}
              </tr>

              {/* Row 9: 16:00 - 17:00 */}
              <tr>
                <td className="p-2 border-r-2 border-foreground font-teletype font-bold text-center bg-secondary/80 text-foreground">
                  16:00 – 17:00
                  <span className="block text-[10px] text-muted-foreground font-normal">
                    PERIOD VIII
                  </span>
                </td>

                {isDayVisible(selectedDay, "MON") && (
                  <EmptyBenchCell
                    label="— Department Hall Dismissal —"
                    dbSchedule={scheduleMap["MON|16:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}
                {isDayVisible(selectedDay, "TUE") && (
                  <EmptyBenchCell
                    label="— Teletype Room Close —"
                    dbSchedule={scheduleMap["TUE|16:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}
                {isDayVisible(selectedDay, "WED") && (
                  <EmptyBenchCell
                    label="— Senate Recess —"
                    dbSchedule={scheduleMap["WED|16:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}
                {isDayVisible(selectedDay, "THU") && (
                  <EmptyBenchCell
                    label="— Advisory Desk Sign-Off —"
                    dbSchedule={scheduleMap["THU|16:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}
                {isDayVisible(selectedDay, "FRI") && (
                  <EmptyBenchCell
                    label="— Campus Gates Lock at 17:30 —"
                    dbSchedule={scheduleMap["FRI|16:00"]}
                    hasDb={hasDbSchedules}
                  />
                )}
              </tr>
            </tbody>
          </table>
        </div>

        {/* Schedule Matrix Footer Ribbon */}
        <div className="bg-secondary border-t-2 border-foreground px-4 py-2 flex flex-wrap justify-between items-center text-xs font-teletype uppercase">
          <div>
            <span className="text-muted-foreground">Schedule Quorum Ratified:</span>{" "}
            <strong className="text-foreground">Campus Police &amp; Registrar Archive Certified</strong>
          </div>
          <div>
            <span className="text-muted-foreground">Folio Dispatch Terminal:</span>{" "}
            <strong className="text-primary font-bold">STN-4 Hollerith Print Press</strong>
          </div>
        </div>
      </section>

      {/* ── THREE COLUMN BROADHEET LOWER PANELS ───────────────────────────── */}
      <section
        className="grid grid-cols-1 md:grid-cols-3 gap-6"
        data-purpose="syllabi-and-attendance-dossiers"
      >
        {/* Panel 1: Registered Course Catalog */}
        <article className="border-2 border-foreground bg-card p-5 press-shadow flex flex-col justify-between">
          <div>
            <div className="border-b-2 border-foreground pb-2 mb-3">
              <span className="text-2xs font-teletype font-bold text-primary uppercase tracking-wider block">
                Curricular Enrollment
              </span>
              <h3 className="font-grotesque font-bold text-xl uppercase tracking-tight text-foreground">
                Registered Syllabi Particulars
              </h3>
            </div>
            <p className="font-press-serif text-xs text-muted-foreground mb-3 italic">
              Official ledger of approved lectures, laboratories, and professorial chairs assigned
              to Matriculant {userInfo.name}:
            </p>

            <div className="space-y-2 font-teletype text-xs">
              {subjects.length > 0 ? (
                subjects.slice(0, 4).map((s) => (
                  <div key={s.id} className="border-2 border-foreground/30 p-2 bg-secondary/40">
                    <div className="flex justify-between items-center font-bold">
                      <span className="text-primary">{s.code}</span>
                      <span>{s.units}.0 UNITS</span>
                    </div>
                    <div className="text-[11px] font-press-serif font-bold text-foreground">
                      {s.name}
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      Assigned Section • Vulcan Foundry Annex
                    </div>
                  </div>
                ))
              ) : (
                <>
                  <div className="border-2 border-foreground/30 p-2 bg-secondary/40">
                    <div className="flex justify-between items-center font-bold">
                      <span className="text-primary">AT-101 / 101L</span>
                      <span>5.0 UNITS</span>
                    </div>
                    <div className="text-[11px] font-press-serif font-bold text-foreground">
                      Thermodynamics &amp; Machine Bench
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      Mon/Wed/Fri 08:00 • Machine Gate 3
                    </div>
                  </div>

                  <div className="border-2 border-foreground/30 p-2 bg-secondary/40">
                    <div className="flex justify-between items-center font-bold">
                      <span className="text-foreground">MATH-104</span>
                      <span>3.0 UNITS</span>
                    </div>
                    <div className="text-[11px] font-press-serif font-bold text-foreground">
                      Calculus &amp; Slide Rule Comp.
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      Tue/Thu 09:00 • Turing Lab 201
                    </div>
                  </div>

                  <div className="border-2 border-foreground/30 p-2 bg-secondary/40">
                    <div className="flex justify-between items-center font-bold">
                      <span className="text-foreground">ELX-110</span>
                      <span>4.0 UNITS</span>
                    </div>
                    <div className="text-[11px] font-press-serif font-bold text-foreground">
                      Vacuum Tube Circuitry &amp; Power
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      Mon/Wed 10:00 • Ampere Annex
                    </div>
                  </div>

                  <div className="border-2 border-foreground/30 p-2 bg-secondary/40">
                    <div className="flex justify-between items-center font-bold">
                      <span className="text-foreground">CYBER-102</span>
                      <span>3.0 UNITS</span>
                    </div>
                    <div className="text-[11px] font-press-serif font-bold text-foreground">
                      Algorithmic Punch-Card Logic
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      Tue/Thu 13:00 • Turing Hall 302
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-foreground text-center">
            <Button
              variant="outline"
              size="sm"
              className="w-full text-xs font-teletype font-bold uppercase py-2"
              onClick={handleDownloadSyllabus}
            >
              Download Detailed Syllabus Dispatch
            </Button>
          </div>
        </article>

        {/* Panel 2: Hollerith Attendance Nixie Terminal */}
        <article className="border-2 border-foreground bg-[#161816] text-[#D4DDD6] p-5 press-shadow flex flex-col justify-between font-teletype">
          <div>
            <div className="border-b border-zinc-700 pb-2 mb-3 flex items-center justify-between">
              <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block">
                Terminal 4-B Audit
              </span>
              <span className="text-[9px] bg-zinc-800 text-zinc-300 px-1 border border-zinc-600">
                PUNCHED CARD IO
              </span>
            </div>
            <h3 className="font-grotesque font-bold text-xl uppercase tracking-tight text-white mb-2">
              Hollerith Attendance &amp; Quorum
            </h3>
            <p className="font-press-serif italic text-xs text-zinc-300 mb-4">
              Mechanical timeclock punch register verified by the Gate 1 Teletype Recorder. Mandatory
              85% presence mandated for term honors.
            </p>

            {/* Nixie digital readout box */}
            <div className="bg-black border border-zinc-700 p-3 text-center mb-4 press-shadow-sm">
              <div className="text-[10px] text-zinc-500 uppercase tracking-widest mb-1">
                RECORDED LECTURE HOURS
              </div>
              <div className="text-3xl font-teletype font-bold tracking-widest text-amber-400">
                {String(attendanceCount).padStart(4, "0")}{" "}
                <span className="text-zinc-600 text-lg font-normal">/ 140 HRS</span>
              </div>
              <div className="text-[10px] text-emerald-400 mt-1 uppercase font-bold">
                ATTENDANCE RATIO: {((attendanceCount / 140) * 100).toFixed(1)}% [QUORUM SATISFIED]
              </div>
            </div>

            <div className="space-y-1.5 text-xs text-zinc-300 border-t border-zinc-800 pt-3">
              <div className="flex justify-between">
                <span>Card Sequence:</span>
                <span className="text-zinc-100 font-bold">
                  #{userInfo.studentId.replace("#", "") || "64-884-TEJADA"}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Last Clock-In:</span>
                <span className="text-zinc-100 font-bold">TODAY 07:54 AM (GATE 3)</span>
              </div>
              <div className="flex justify-between">
                <span>Card Status:</span>
                <span className="text-emerald-400 font-bold">UNPUNCHED VOID ZERO</span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-zinc-800">
            <Button
              variant="default"
              size="sm"
              className="w-full font-teletype font-bold text-xs uppercase py-2 press-shadow-sm"
              onClick={handleAttendanceStamp}
            >
              Stamp Class Attendance Hollerith Card
            </Button>
          </div>
        </article>

        {/* Panel 3: Campus Curricular Statutes */}
        <article className="border-2 border-foreground bg-card p-5 press-shadow flex flex-col justify-between">
          <div>
            <div className="border-b-2 border-foreground pb-2 mb-3">
              <span className="text-2xs font-teletype font-bold text-primary uppercase tracking-wider block">
                Registrar Imprimatur
              </span>
              <h3 className="font-grotesque font-bold text-xl uppercase tracking-tight text-foreground">
                Campus Curricular Statutes
              </h3>
            </div>

            <div className="space-y-3 font-press-serif text-xs leading-relaxed text-foreground/90">
              <div className="border-l-2 border-primary pl-2.5">
                <strong className="font-bold font-teletype text-2xs block uppercase text-foreground">
                  § 14. Punctuality of Attendance
                </strong>
                <span>
                  Collegiate bells sound precisely at eight minutes prior to the hour. Students
                  arriving following the chime will surrender lecture slips to the Gate Beadle.
                </span>
              </div>

              <div className="border-l-2 border-foreground pl-2.5">
                <strong className="font-bold font-teletype text-2xs block uppercase text-foreground">
                  § 22. Machine Shop Apparel
                </strong>
                <span>
                  Canvas or drill-cotton safety aprons and lead-shielded safety spectacles must be
                  worn inside Machine Shop Gate 3 at all times without exception.
                </span>
              </div>

              <div className="border-l-2 border-foreground pl-2.5">
                <strong className="font-bold font-teletype text-2xs block uppercase text-foreground">
                  § 39. Slide Rule Standardization
                </strong>
                <span>
                  Only Mannheim or log-log duplex slide rules stamped by the CIT Mathematical Guild
                  are authorized for midterm computational examinations.
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-foreground font-teletype text-[10px] text-muted-foreground flex justify-between items-center">
            <span>RATIFIED: SENATE BILL 1964-04</span>
            <span className="text-primary font-bold uppercase">OFFICIAL SEAL</span>
          </div>
        </article>
      </section>

      {/* ── FOLIO PAGINATION ──────────────────────────────────────────────── */}
      <nav
        aria-label="Folio Pagination"
        className="border-t-2 border-b-2 border-foreground py-2 mb-8 flex flex-wrap items-center justify-between font-teletype text-xs uppercase gap-2"
      >
        <div className="font-bold text-foreground">
          SECTION FOLIO:{" "}
          <span className="text-primary font-bold">
            SECTION S • SHEET {activeSheet} OF 3 ({activeSheet === 1 ? "MICHAELMAS ROSTER" : activeSheet === 2 ? "LABORATORY PRACTICUMS" : "EXAMINATION FOLIO"})
          </span>
        </div>

        <div className="flex items-center space-x-1">
          <Button
            variant="outline"
            size="xs"
            disabled={activeSheet === 1}
            onClick={() => setActiveSheet((prev) => Math.max(1, prev - 1))}
          >
            ← PREV
          </Button>

          {[1, 2, 3].map((page) => (
            <Button
              key={page}
              variant={activeSheet === page ? "default" : "outline"}
              size="xs"
              onClick={() => setActiveSheet(page)}
            >
              {page}
            </Button>
          ))}

          <Button
            variant="outline"
            size="xs"
            disabled={activeSheet === 3}
            onClick={() => setActiveSheet((prev) => Math.min(3, prev + 1))}
          >
            NEXT →
          </Button>
        </div>

        <div className="text-muted-foreground text-2xs">
          SENATE PRESS OPERATOR: <strong className="text-foreground">STN-4 LINOTYPE</strong>
        </div>
      </nav>
    </div>
  );
}

function isDayVisible(filter: DayFilter, day: "MON" | "TUE" | "WED" | "THU" | "FRI"): boolean {
  if (filter === "ALL" || filter === "SAT") return true;
  return filter === day;
}

interface ScheduleCellBlockProps {
  code: string;
  flag?: string;
  badge: string;
  title: string;
  instructor: string;
  room: string;
  hours: string;
  border?: string;
  highlight?: boolean;
  dbSchedule?: ClassSchedule | null;
  hasDb?: boolean;
}

function ScheduleCellBlock({
  code,
  flag,
  badge,
  title,
  instructor,
  room,
  hours,
  border = "border-l-primary",
  highlight = false,
  dbSchedule,
  hasDb,
}: ScheduleCellBlockProps) {
  // If there are real database schedules and one matches this slot, use it!
  const finalCode = hasDb && dbSchedule ? dbSchedule.subjects?.code ?? code : code;
  const finalTitle = hasDb && dbSchedule ? dbSchedule.subjects?.name ?? title : title;
  const finalInstructor =
    hasDb && dbSchedule?.personnel
      ? `${dbSchedule.personnel.first_name} ${dbSchedule.personnel.last_name}`
      : instructor;
  const finalRoom = hasDb && dbSchedule?.room ? dbSchedule.room : room;
  const finalHours =
    hasDb && dbSchedule
      ? `${dbSchedule.start_time.slice(0, 5)}–${dbSchedule.end_time.slice(0, 5)}`
      : hours;

  return (
    <td
      className={cn(
        "p-2.5 border-r-2 last:border-r-0 border-foreground align-top relative border-l-4",
        border,
        highlight ? "bg-primary/10" : "bg-card",
      )}
    >
      <div className="font-teletype text-[9px] flex items-center justify-between font-bold uppercase mb-0.5">
        <span className={cn(highlight ? "text-primary font-black" : "text-foreground")}>
          {finalCode} {flag ? `• ${flag}` : ""}
        </span>
        <Badge
          variant={badge === "REQUIRED" || highlight ? "default" : "secondary"}
          size="sm"
          className="text-[8px] px-1 py-0 h-4 font-teletype font-bold tracking-wider"
        >
          {badge}
        </Badge>
      </div>

      <div
        className={cn(
          "font-grotesque font-bold text-sm leading-tight mt-0.5",
          highlight ? "text-primary" : "text-foreground",
        )}
      >
        {finalTitle}
      </div>

      <div className="text-[11px] italic text-muted-foreground font-press-serif mt-0.5">
        {finalInstructor}
      </div>

      <div className="mt-2 text-[9px] font-teletype text-muted-foreground border-t border-foreground/20 pt-1 flex justify-between font-bold">
        <span>{finalRoom}</span>
        <span className="text-foreground">{finalHours}</span>
      </div>
    </td>
  );
}

function EmptyBenchCell({
  label,
  dbSchedule,
  hasDb,
}: {
  label: string;
  dbSchedule?: ClassSchedule | null;
  hasDb?: boolean;
}) {
  if (hasDb && dbSchedule) {
    return (
      <ScheduleCellBlock
        code={dbSchedule.subjects?.code ?? "SUBJ"}
        badge="CLASS"
        title={dbSchedule.subjects?.name ?? "Class Session"}
        instructor={
          dbSchedule.personnel
            ? `${dbSchedule.personnel.first_name} ${dbSchedule.personnel.last_name}`
            : "Staff"
        }
        room={dbSchedule.room ?? "TBD"}
        hours={`${dbSchedule.start_time.slice(0, 5)}–${dbSchedule.end_time.slice(0, 5)}`}
        border="border-l-foreground"
      />
    );
  }

  return (
    <td className="p-2.5 border-r-2 last:border-r-0 border-foreground bg-secondary/30 text-muted-foreground font-teletype text-[10px] italic text-center align-middle">
      {label}
    </td>
  );
}
