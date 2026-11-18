import { getCurrentUserProfile } from "@/lib/supabase/current-user";
import { createClient } from "@/lib/supabase/server";
import {
  getStudentTimetable,
  getFacultySchedule,
  getAllClassSchedules,
  getSubjects,
} from "@/features/schedule/action/queries";
import { Masthead } from "@/components/layouts/Masthead";
import { DeskDispatchTicker } from "@/components/layouts/DeskDispatchTicker";
import { mastheadDateline } from "@/utils/formatters";
import ScheduleClient from "./ScheduleClient";
import type { ClassSchedule, Subject } from "@/features/schedule/types";

const ACADEMIC_YEAR = "2026-27";

const TIME_SLOTS: string[] = [
  "08:00",
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
];

function groupSchedulesByDayAndTime(
  schedules: ClassSchedule[],
): Record<string, ClassSchedule | null> {
  const map: Record<string, ClassSchedule | null> = {};
  TIME_SLOTS.forEach((time) => {
    ["MON", "TUE", "WED", "THU", "FRI"].forEach((day) => {
      map[`${day}|${time}`] = null;
    });
  });
  schedules.forEach((s) => {
    map[`${s.day_of_week}|${s.start_time}`] = s;
  });
  return map;
}

export interface StudentUserInfo {
  id?: string;
  name: string;
  studentId: string;
  course: string;
  major?: string | null;
  standing: string;
  rfidUid?: string | null;
  advisor: string;
  registeredLoad: string;
  role: "student" | "faculty" | "admin" | "guest";
}

export default async function SchedulePage() {
  const current = await getCurrentUserProfile();
  const profile = current?.profile;
  const roleId = (profile?.role_id as number) ?? null;

  const schedules: ClassSchedule[] = [];
  let userInfo: StudentUserInfo = {
    name: "Revert Laurence Tejada",
    studentId: "#214290",
    course: "Bachelor of Industrial Technology",
    major: "Internal Combustion Systems & Automotive Machine Tooling",
    standing: "1st Year Classman",
    rfidUid: "17884224",
    advisor: "Prof. S. Sterling, D.Sc.",
    registeredLoad: "21.0 Units (7 Courses)",
    role: "guest",
  };

  const supabase = await createClient();

  if (roleId === 2 && current?.user) {
    userInfo.role = "student";
    const [timetableResult, studentResult] = await Promise.all([
      getStudentTimetable(current.user.id, ACADEMIC_YEAR),
      supabase
        .from("students")
        .select("*, courses ( name, code ), majors ( name, code )")
        .eq("id", current.user.id)
        .maybeSingle(),
    ]);

    if (timetableResult.success) {
      schedules.push(...timetableResult.data.classSchedule);
    }

    if (studentResult.data) {
      const s = studentResult.data;
      userInfo = {
        id: s.id,
        name: `${s.first_name} ${s.last_name}`,
        studentId: s.student_id ? `#${s.student_id}` : "#214290",
        course: s.courses?.name ?? "Bachelor of Industrial Technology",
        major: s.majors?.name ?? null,
        standing: s.year_level ? `${s.year_level} Classman` : "1st Year Classman",
        rfidUid: s.rfid_uid ?? "17884224",
        advisor: "Prof. S. Sterling, D.Sc.",
        registeredLoad: schedules.length > 0 ? `${schedules.length * 3}.0 Units (${schedules.length} Courses)` : "21.0 Units (7 Courses)",
        role: "student",
      };
    }
  } else if (roleId === 1 && current?.user) {
    userInfo.role = "faculty";
    const [facultyResult, personnelResult] = await Promise.all([
      getFacultySchedule(current.user.id, ACADEMIC_YEAR),
      supabase
        .from("personnel")
        .select("*, ranks ( name ), designations ( name )")
        .eq("id", current.user.id)
        .maybeSingle(),
    ]);

    if (facultyResult.success) {
      schedules.push(...facultyResult.data);
    }

    if (personnelResult.data) {
      const p = personnelResult.data;
      userInfo = {
        id: p.id,
        name: `${p.first_name} ${p.last_name}`,
        studentId: p.employee_id ? `EMP #${p.employee_id}` : "FACULTY",
        course: p.designations?.name ?? "Department of Industrial Technology",
        major: p.ranks?.name ?? "Professorial Chair",
        standing: p.ranks?.name ?? "Full Professor",
        rfidUid: "FAC-AUDITED",
        advisor: "Academic Senate Presidium",
        registeredLoad: schedules.length > 0 ? `${schedules.length * 3}.0 Units (${schedules.length} Assigned Sections)` : "18.0 Teaching Units",
        role: "faculty",
      };
    }
  } else {
    if (roleId === 0) userInfo.role = "admin";
    const result = await getAllClassSchedules(ACADEMIC_YEAR);
    if (result.success) {
      schedules.push(...result.data);
    }
  }

  const scheduleMap = groupSchedulesByDayAndTime(schedules);

  let subjects: Subject[] = [];
  const subjectsResult = await getSubjects();
  if (subjectsResult.success) {
    subjects = subjectsResult.data;
  }

  const todayFormatted = mastheadDateline();

  return (
    <div className="flex flex-col">
      {/* SENATE DISPATCH WIRE */}
      <DeskDispatchTicker
        label="CIT Senate Dispatch"
        headline="Student Curricular Timetable & Lecture Roster • Folio SC-1964-08"
        transmission="Schedule-Reg/01"
        chips={[
          { label: `Matriculant: ${userInfo.name} (${userInfo.studentId})` },
          { label: `Term: ${ACADEMIC_YEAR} (Michaelmas)`, strong: true },
        ]}
      />

      {/* MASTER NEWSPAPER MASTHEAD */}
      <Masthead
        title="The Timetable Gazette"
        tagline="Official Weekly Lecture Syllabus & Laboratory Practicum"
        topLeft="Vol. XXXVI • Curriculum Folio 18"
        topCenter="Aklan State University — College of Industrial Technology"
        topRight="Registrar Archive • Section P-18"
        left="Established Autumn Term 1928"
        center="Official Academic Timetable of the CIT"
        right={todayFormatted}
      />

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-8 space-y-8">
        <ScheduleClient
          scheduleMap={scheduleMap}
          timeSlots={TIME_SLOTS}
          subjects={subjects}
          userInfo={userInfo}
          academicYear={ACADEMIC_YEAR}
          hasDbSchedules={schedules.length > 0}
        />
      </main>
    </div>
  );
}
