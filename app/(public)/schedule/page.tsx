import { getCurrentUserProfile } from "@/lib/supabase/current-user";
import { createClient } from "@/lib/supabase/server";
import {
  getAllClassSchedules,
  getAllStudentEnrollments,
  getClassSections,
  getCourseOptions,
  getFacultyOptions,
  getFacultySchedule,
  getMajorOptions,
  getStudentOptions,
  getStudentTimetable,
  getSubjects,
  getScheduleSchemaStatus,
  resolveClassSectionId,
} from "@/features/schedule/action/queries";
import { Masthead } from "@/components/layouts/Masthead";
import { DeskDispatchTicker } from "@/components/layouts/DeskDispatchTicker";
import { mastheadDateline } from "@/utils/formatters";
import { ROLES } from "@/utils/constants/roles";
import ScheduleClient from "./ScheduleClient";
import type {
  ClassSchedule,
  StudentOption,
  StudentSubjectEnrollment,
  Subject,
} from "@/features/schedule/types";

export const dynamic = "force-dynamic";

const ACADEMIC_YEAR = "2026-27";

const TIME_SLOTS: string[] = [
  "07:00",
  "08:00",
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
];

export interface ScheduleUserInfo {
  id?: string;
  name: string;
  identifier: string;
  role: "student" | "faculty" | "admin" | "guest";
  subtitle: string;
  /** Secondary line: RFID, employee ID, or office note. */
  detail?: string | null;
  /** The student's resolved class section for the term, when it exists. */
  classSectionId?: string | null;
}

interface StudentRow {
  id: string;
  student_id: string | null;
  first_name: string;
  last_name: string;
  rfid_uid: string | null;
  course_id: string | null;
  major_id: string | null;
  year_level: string | null;
  section: string | null;
  courses?: { name: string; code: string } | null;
  majors?: { name: string; code: string } | null;
}

interface PersonnelRow {
  id: string;
  first_name: string;
  last_name: string;
  employee_id: string | null;
  ranks?: { name: string } | null;
  designations?: { name: string } | null;
}

export default async function SchedulePage() {
  const current = await getCurrentUserProfile();
  const roleId = (current?.profile?.role_id as number) ?? null;
  const isAdmin = roleId === ROLES.ADMIN;
  const supabase = await createClient();

  let userInfo: ScheduleUserInfo = {
    name: "Public Reading Room",
    identifier: "GUEST",
    role: "guest",
    subtitle: "Class timetable · the register is open to the public.",
  };

  let personalSchedules: ClassSchedule[] = [];
  let personalEnrollments: StudentSubjectEnrollment[] = [];
  let defaultSectionId: string | null = null;

  if (roleId === ROLES.STUDENT && current?.user) {
    const [{ data }, timetable] = await Promise.all([
      supabase
        .from("students")
        .select(
          "id, student_id, first_name, last_name, rfid_uid, course_id, major_id, year_level, section, courses ( name, code ), majors ( name, code )",
        )
        .eq("id", current.user.id)
        .maybeSingle(),
      getStudentTimetable(current.user.id, ACADEMIC_YEAR),
    ]);

    const student = data as unknown as StudentRow | null;

    if (student) {
      defaultSectionId = await resolveClassSectionId(
        {
          course_id: student.course_id,
          major_id: student.major_id,
          year_level: student.year_level,
          section: student.section,
        },
        ACADEMIC_YEAR,
      );

      const course = student.courses
        ? `${student.courses.code} — ${student.courses.name}`
        : "Course not recorded";
      const major = student.majors?.name
        ? ` (Major in ${student.majors.name})`
        : "";

      userInfo = {
        id: student.id,
        name: `${student.first_name} ${student.last_name}`,
        identifier: student.student_id ? `#${student.student_id}` : "NO ID",
        role: "student",
        subtitle: `${course}${major}`,
        detail:
          student.year_level && student.section
            ? `${student.year_level} · Section ${student.section}`
            : "Year and section not recorded",
        classSectionId: defaultSectionId,
      };
    } else {
      userInfo = {
        id: current.user.id,
        name: "Student record pending",
        identifier: "NO ID",
        role: "student",
        subtitle: "Complete your student profile to receive a timetable.",
      };
    }

    if (timetable.success) {
      personalSchedules = timetable.data.classSchedule;
      personalEnrollments = timetable.data.enrollments;
    }
  } else if (roleId === ROLES.FACULTY && current?.user) {
    const [{ data }, load] = await Promise.all([
      supabase
        .from("personnel")
        .select(
          "id, first_name, last_name, employee_id, ranks ( name ), designations ( name )",
        )
        .eq("id", current.user.id)
        .maybeSingle(),
      getFacultySchedule(current.user.id, ACADEMIC_YEAR),
    ]);

    const person = data as unknown as PersonnelRow | null;

    userInfo = {
      id: current.user.id,
      name: person
        ? `${person.first_name} ${person.last_name}`
        : "Faculty record pending",
      identifier: person?.employee_id
        ? `EMP #${person.employee_id}`
        : "FACULTY",
      role: "faculty",
      subtitle:
        person?.designations?.name ??
        person?.ranks?.name ??
        "Instructional staff · College of Industrial Technology",
      detail: person?.ranks?.name ?? null,
    };

    if (load.success) {
      personalSchedules = load.data;
    }
  } else if (isAdmin && current?.user) {
    const [{ data }, load] = await Promise.all([
      supabase
        .from("personnel")
        .select("id, first_name, last_name, employee_id, ranks ( name )")
        .eq("id", current.user.id)
        .maybeSingle(),
      // Admins may also carry a teaching load; their default view is their own.
      getFacultySchedule(current.user.id, ACADEMIC_YEAR),
    ]);

    const person = data as unknown as PersonnelRow | null;

    userInfo = {
      id: current.user.id,
      name: person
        ? `${person.first_name} ${person.last_name}`
        : "Registrar's Office",
      identifier: person?.employee_id
        ? `EMP #${person.employee_id}`
        : "ADMIN",
      role: "admin",
      subtitle:
        person?.ranks?.name ??
        "Curricular Directorate · timetable and enrollment authority",
      detail: "Full read and write access to the class register.",
    };

    if (load.success) {
      personalSchedules = load.data;
    }
  }

  const [
    subjectsResult,
    coursesResult,
    majorsResult,
    facultyResult,
    sectionsResult,
    allSchedulesResult,
    enrollmentsResult,
  ] = await Promise.all([
    getSubjects(),
    getCourseOptions(),
    getMajorOptions(),
    getFacultyOptions(),
    getClassSections(ACADEMIC_YEAR),
    getAllClassSchedules(ACADEMIC_YEAR),
    // Only admins see the whole exception register. Students and faculty get
    // their own enrollments from the personal timetable above, so another
    // student's rows never reach the client.
    isAdmin
      ? getAllStudentEnrollments(ACADEMIC_YEAR)
      : Promise.resolve({
          success: true as const,
          data: [] as StudentSubjectEnrollment[],
        }),
  ]);

  // The student directory includes names and student numbers, so it is only
  // loaded for the registrar. Guests, students, and faculty see aggregate
  // class counts instead.
  const studentsResult = isAdmin
    ? await getStudentOptions()
    : { success: true as const, data: [] as StudentOption[] };

  const subjects: Subject[] = subjectsResult.success ? subjectsResult.data : [];
  const courses = coursesResult.success ? coursesResult.data : [];
  const majors = majorsResult.success ? majorsResult.data : [];
  const faculty = facultyResult.success ? facultyResult.data : [];
  const students = studentsResult.success ? studentsResult.data : [];
  const classSections = sectionsResult.success ? sectionsResult.data : [];
  const allSchedules = allSchedulesResult.success ? allSchedulesResult.data : [];
  const enrollments = isAdmin
    ? enrollmentsResult.success
      ? enrollmentsResult.data
      : []
    : personalEnrollments;

  if (!defaultSectionId) {
    defaultSectionId = classSections[0]?.id ?? null;
  }

  const schemaStatus = await getScheduleSchemaStatus();
  const schemaNotice =
    schemaStatus === "missing"
      ? {
          title: "Class register not installed",
          body: "The class_sections, class_subject_assignments, and student_subject_enrollments tables are missing from this Supabase project. Run supabase/migrations/20261118000000_class_sections.sql in the SQL editor, then reload this page.",
        }
      : schemaStatus === "error"
        ? {
            title: "Class register unavailable",
            body: "The class register could not be read. Check the Supabase connection and row-level security policies, then reload this page.",
          }
        : null;

  const todayFormatted = mastheadDateline();

  return (
    <div className="flex flex-col">
      <DeskDispatchTicker
        label="Registrar Dispatch"
        headline="Class Timetable, Subject Assignments & Irregular Student Register"
        transmission="Schedule-Reg/01"
        chips={[
          { label: `${userInfo.name} · ${userInfo.identifier}` },
          { label: `Term: AY ${ACADEMIC_YEAR}`, strong: true },
          { label: `${allSchedules.length} Scheduled Slots` },
        ]}
      />

      <Masthead
        title="The Timetable Gazette"
        tagline="Official weekly lecture syllabus & laboratory practicum"
        topLeft="Vol. XXXVI • Curriculum Folio 18"
        topCenter="Aklan State University — College of Industrial Technology"
        topRight="Registrar Archive • Section P-18"
        left="Established Autumn Term 1928"
        center="Official Academic Timetable of the CIT"
        right={todayFormatted}
      />

      <main className="mx-auto w-full max-w-7xl space-y-8 px-4 py-6 sm:px-8">
        {schemaNotice ? (
          <section
            role="status"
            className="border-2 border-destructive bg-destructive/10 p-4 press-shadow sm:p-5"
          >
            <span className="w-fit bg-destructive px-2 py-0.5 font-teletype text-[10px] font-bold tracking-wider text-white uppercase">
              Registrar Notice
            </span>
            <h2 className="mt-2 font-grotesque text-lg font-bold tracking-tight text-foreground uppercase">
              {schemaNotice.title}
            </h2>
            <p className="mt-1 font-press-serif text-xs italic leading-relaxed text-foreground">
              {schemaNotice.body}
            </p>
          </section>
        ) : null}

        <ScheduleClient
          userInfo={userInfo}
          isAdmin={isAdmin}
          academicYear={ACADEMIC_YEAR}
          timeSlots={TIME_SLOTS}
          subjects={subjects}
          courses={courses}
          majors={majors}
          faculty={faculty}
          students={students}
          classSections={classSections}
          allSchedules={allSchedules}
          personalSchedules={personalSchedules}
          enrollments={enrollments}
          defaultSectionId={defaultSectionId}
        />
      </main>
    </div>
  );
}
