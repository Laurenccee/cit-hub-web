import { redirect } from "next/navigation";
import { getCurrentUserProfile } from "@/lib/supabase/current-user";
import { ROLES } from "@/utils/constants/roles";
import { ROUTES } from "@/utils/constants/routes";
import {
  getStudentDirectory,
  getStudentsPageData,
} from "@/features/students/action/queries";
import StudentDirectory from "@/features/students/components/StudentDirectory";
import { DeskDispatchTicker } from "@/components/layouts/DeskDispatchTicker";
import { Masthead } from "@/components/layouts/Masthead";
import { mastheadDateline } from "@/utils/formatters";

export default async function StudentsPage() {
  const current = await getCurrentUserProfile();

  if (!current) redirect(ROUTES.SIGN_IN);

  const roleId = current.profile?.role_id;
  if (roleId !== ROLES.ADMIN && roleId !== ROLES.PIONEER) {
    redirect(ROUTES.HOME);
  }

  const [{ data: directory }, { courses, majors }] = await Promise.all([
    getStudentDirectory(),
    getStudentsPageData(),
  ]);

  const roster = directory ?? [];
  const todayFormatted = mastheadDateline();

  return (
    <div className="flex flex-col">
      {/* REGISTRAR DISPATCH WIRE */}
      <DeskDispatchTicker
        label="CIT Registrar Dispatch"
        headline="Official Register of Enrolled Students • The Student Gazette"
        transmission="Student-Roll/Reg-04"
        chips={[
          { label: "Accreditation: Registrar Certified" },
          {
            label: `Enrolled: ${roster.length.toLocaleString()} on register`,
            strong: true,
          },
        ]}
      />

      <Masthead
        title="The Student Records"
        tagline="Established Autumn Term 1928"
        topLeft="Enrolled roster: pioneers, scholars & graduating class"
        topCenter="The Metropolitan Collegiate Journal of CIT Record"
        topRight="Registrar Archive Bureau • Section S"
        left="Vol. XXXVII • Registrar Folio 04"
        center="Official Student Guild, Pioneer Corps & Scholars Roster"
        right={todayFormatted}
      />

      <div className="mx-auto w-full max-w-7xl space-y-8 px-4 py-6 sm:px-8">
        <StudentDirectory students={roster} courses={courses} majors={majors} />
      </div>
    </div>
  );
}
