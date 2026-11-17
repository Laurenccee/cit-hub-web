import { getCurrentUserProfile } from "@/lib/supabase/current-user";
import { ROLES } from "@/utils/constants/roles";
import {
  getSubjects,
  getFacultySchedule,
  getStudentTimetable,
  getAllClassSchedules,
  getAllStudentSubjectOverrides,
  getFacultyOptions,
  getStudentOptions,
} from "@/features/schedule/action/queries";
import { PageSection } from "@/components/layouts/PageLayout";
import { PageHeader } from "@/components/layouts/PageLayout";
import { PageContainer } from "@/components/layouts/PageLayout";
import ScheduleHeader from "@/features/schedule/components/ScheduleHeader";
import ScheduleMatrix from "@/features/schedule/components/ScheduleMatrix";
import type {
  ClassSchedule,
  Subject,
  FacultyOption,
  StudentOption,
} from "@/features/schedule/types";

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

export default async function SchedulePage() {
  const current = await getCurrentUserProfile();
  const profile = current?.profile;
  const roleId = (profile?.role_id as number) ?? null;
  const isAdmin = roleId === ROLES.ADMIN;

  let view: "student" | "faculty" | "class" = "class";
  const schedules: ClassSchedule[] = [];

  if (roleId === ROLES.STUDENT && current?.user) {
    view = "student";
    const result = await getStudentTimetable(current.user.id, ACADEMIC_YEAR);
    if (result.success) {
      schedules.push(...result.data.classSchedule);
    }
  } else if (roleId === ROLES.FACULTY && current?.user) {
    view = "faculty";
    const result = await getFacultySchedule(current.user.id, ACADEMIC_YEAR);
    if (result.success) {
      schedules.push(...result.data);
    }
  } else {
    const result = await getAllClassSchedules(ACADEMIC_YEAR);
    if (result.success) {
      schedules.push(...result.data);
    }
  }

  const scheduleMap = groupSchedulesByDayAndTime(schedules);

  // Admin: fetch lookup data + full lists
  let faculty: FacultyOption[] = [];
  let subjects: Subject[] = [];
  let students: StudentOption[] = [];
  let allClassSchedules: ClassSchedule[] = [];
  let allOverrides: {
    id: string;
    student_id: string;
    subject_id: string;
    class_schedule_id?: string | null;
    academic_year: string;
    is_active: boolean;
  }[] = [];

  if (isAdmin) {
    const [fResult, sResult, stResult, csResult, oResult] =
      await Promise.all([
        getFacultyOptions(),
        getSubjects(),
        getStudentOptions(),
        getAllClassSchedules(ACADEMIC_YEAR),
        getAllStudentSubjectOverrides(ACADEMIC_YEAR),
      ]);
    if (fResult.success) faculty = fResult.data;
    if (sResult.success) subjects = sResult.data;
    if (stResult.success) students = stResult.data;
    if (csResult.success) allClassSchedules = csResult.data;
    if (oResult.success) allOverrides = oResult.data;
  }

  return (
    <PageSection>
      <PageContainer maxWidth="7xl" padded>
        <PageHeader
          eyebrow="Academic Timetable"
          title="Class Schedule"
          description={
            view === "student"
              ? "Your personal weekly timetable, including any subjects assigned outside your class section."
              : view === "faculty"
                ? "All subjects you teach this term, organized by day and time."
                : "Master weekly timetable for each class section. Filter by course, year, major, and section."
          }
        />

        {view === "student" && (
          <div className="mb-6 border-2 border-foreground bg-card p-4">
            <h2 className="font-grotesque text-lg font-bold uppercase tracking-wide text-foreground mb-2">
              Your Timetable
            </h2>
            <p className="font-press-serif text-sm italic text-muted-foreground">
              Classes are drawn from your enrolled course, year level, and
              section. Subjects marked &quot;IRREGULAR&quot; are assigned to you
              individually outside your class section.
            </p>
          </div>
        )}

        <ScheduleHeader
          academicYear={ACADEMIC_YEAR}
          years={[ACADEMIC_YEAR]}
          onYearChange={() => {}}
          selectedDay="ALL"
          onDayChange={() => {}}
        />

        <div className="mt-4">
          <ScheduleMatrix schedules={scheduleMap} timeSlots={TIME_SLOTS} />
        </div>

        {isAdmin && (
          <>
            <section className="mt-12 border-2 border-foreground bg-card p-6">
              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-4">
                <div>
                  <h2 className="font-grotesque text-lg font-bold uppercase tracking-wide text-foreground">
                    Subject Catalog
                  </h2>
                  <p className="font-press-serif text-xs italic text-muted-foreground">
                    Subjects offered by the college.
                  </p>
                </div>
                <button
                  onClick={() => {}}
                  className="flex items-center gap-2 font-teletype text-xs font-bold uppercase tracking-widest text-foreground hover:text-primary transition-colors"
                >
                  <span className="text-[10px]">Create Subject</span>
                </button>
              </div>
              <div className="overflow-x-auto border-2 border-foreground">
                <table className="w-full border-collapse text-sm font-teletype">
                  <thead>
                    <tr className="bg-[#E3E1D7] text-foreground border-b-2 border-foreground">
                      <th className="p-3 text-left font-bold">Code</th>
                      <th className="p-3 text-left font-bold">Name</th>
                      <th className="p-3 text-center font-bold">Units</th>
                      <th className="p-3 text-right font-bold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-foreground/30">
                    {subjects.map((s) => (
                      <tr key={s.id} className="hover:bg-secondary/30">
                        <td className="p-3 font-bold">{s.code}</td>
                        <td className="p-3">{s.name}</td>
                        <td className="p-3 text-center">{s.units}</td>
                        <td className="p-3 text-right flex gap-2 justify-end">
                          <button
                            className="border-2 border-foreground bg-card px-2 py-1 font-teletype text-[10px] font-bold uppercase text-foreground transition-colors hover:bg-foreground hover:text-background"
                          >
                            Edit
                          </button>
                          <button
                            className="border-2 border-destructive bg-card px-2 py-1 font-teletype text-[10px] font-bold uppercase text-destructive transition-colors hover:bg-destructive hover:text-background"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                    {subjects.length === 0 && (
                      <tr>
                        <td colSpan={4} className="p-4 text-center text-muted-foreground text-xs italic">
                          No subjects yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="mt-8 border-2 border-foreground bg-card p-6">
              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-4">
                <div>
                  <h2 className="font-grotesque text-lg font-bold uppercase tracking-wide text-foreground">
                    Class Schedule Assignments
                  </h2>
                  <p className="font-press-serif text-xs italic text-muted-foreground">
                    Assign subjects to class sections (course + year + major + section).
                    Every student in that section sees the subject on their timetable.
                  </p>
                </div>
                <button
                  onClick={() => {}}
                  className="flex items-center gap-2 font-teletype text-xs font-bold uppercase tracking-widest text-foreground hover:text-primary transition-colors"
                >
                  <span className="text-[10px]">Assign Subject to Class</span>
                </button>
              </div>
              <div className="overflow-x-auto border-2 border-foreground">
                <table className="w-full border-collapse text-sm font-teletype">
                  <thead>
                    <tr className="bg-[#E3E1D7] text-foreground border-b-2 border-foreground">
                      <th className="p-3 text-left font-bold">Subject</th>
                      <th className="p-3 text-left font-bold">Class</th>
                      <th className="p-3 text-left font-bold">Day / Time</th>
                      <th className="p-3 text-left font-bold">Instructor</th>
                      <th className="p-3 text-center font-bold">Room</th>
                      <th className="p-3 text-right font-bold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-foreground/30">
                    {allClassSchedules.map((cs) => {
                      const subj = subjects.find((s) => s.id === cs.subject_id);
                      const inst = faculty.find((f) => f.id === cs.instructor_id);
                      return (
                        <tr key={cs.id} className="hover:bg-secondary/30">
                          <td className="p-3 font-bold">{subj?.code ?? "—"}</td>
                          <td className="p-3">
                            {cs.year_level} {cs.section} — {cs.course_id ? "Course" : "—"}
                          </td>
                          <td className="p-3">
                            {cs.day_of_week} {cs.start_time}–{cs.end_time}
                          </td>
                          <td className="p-3">
                            {inst ? `${inst.first_name} ${inst.last_name}` : "—"}
                          </td>
                          <td className="p-3 text-center">{cs.room ?? "—"}</td>
                          <td className="p-3 text-right flex gap-2 justify-end">
                            <button
                              className="border-2 border-foreground bg-card px-2 py-1 font-teletype text-[10px] font-bold uppercase text-foreground transition-colors hover:bg-foreground hover:text-background"
                            >
                              Edit
                            </button>
                            <button
                              className="border-2 border-destructive bg-card px-2 py-1 font-teletype text-[10px] font-bold uppercase text-destructive transition-colors hover:bg-destructive hover:text-background"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {allClassSchedules.length === 0 && (
                      <tr>
                        <td colSpan={6} className="p-4 text-center text-muted-foreground text-xs italic">
                          No class schedules yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="mt-8 border-2 border-foreground bg-card p-6">
              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-4">
                <div>
                  <h2 className="font-grotesque text-lg font-bold uppercase tracking-wide text-foreground">
                    Student Subject Overrides
                  </h2>
                  <p className="font-press-serif text-xs italic text-muted-foreground">
                    Assign subjects to individual irregular students outside their
                    class section (sit-in flexibility).
                  </p>
                </div>
                <button
                  onClick={() => {}}
                  className="flex items-center gap-2 font-teletype text-xs font-bold uppercase tracking-widest text-foreground hover:text-primary transition-colors"
                >
                  <span className="text-[10px]">Add Student Override</span>
                </button>
              </div>
              <div className="overflow-x-auto border-2 border-foreground">
                <table className="w-full border-collapse text-sm font-teletype">
                  <thead>
                    <tr className="bg-[#E3E1D7] text-foreground border-b-2 border-foreground">
                      <th className="p-3 text-left font-bold">Student</th>
                      <th className="p-3 text-left font-bold">Subject</th>
                      <th className="p-3 text-left font-bold">Academic Year</th>
                      <th className="p-3 text-center font-bold">Status</th>
                      <th className="p-3 text-right font-bold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-foreground/30">
                    {allOverrides.map((o) => {
                      const student = students.find((s) => s.id === o.student_id);
                      const subj = subjects.find((s) => s.id === o.subject_id);
                      return (
                        <tr key={o.id} className="hover:bg-secondary/30">
                          <td className="p-3 font-bold">
                            {student?.first_name} {student?.last_name} ({student?.student_id ?? "—"})
                          </td>
                          <td className="p-3">
                            {subj?.code ?? "—"} — {subj?.name ?? "—"}
                          </td>
                          <td className="p-3">{o.academic_year}</td>
                          <td className="p-3 text-center">
                            <span className={
                              o.is_active
                                ? "border-2 border-primary bg-primary/10 px-2 py-0.5 font-teletype text-[10px] font-bold uppercase text-primary"
                                : "border-2 border-destructive bg-destructive/10 px-2 py-0.5 font-teletype text-[10px] font-bold uppercase text-destructive"
                            }>
                              {o.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td className="p-3 text-right flex gap-2 justify-end">
                            <button
                              className="border-2 border-foreground bg-card px-2 py-1 font-teletype text-[10px] font-bold uppercase text-foreground transition-colors hover:bg-foreground hover:text-background"
                            >
                              Edit
                            </button>
                            <button
                              className="border-2 border-destructive bg-card px-2 py-1 font-teletype text-[10px] font-bold uppercase text-destructive transition-colors hover:bg-destructive hover:text-background"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {allOverrides.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-4 text-center text-muted-foreground text-xs italic">
                          No student overrides yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </PageContainer>
    </PageSection>
  );
}
