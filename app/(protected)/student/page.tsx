import { redirect } from "next/navigation";
import { getCurrentUserProfile } from "@/lib/supabase/current-user";
import { ROLES } from "@/utils/constants/roles";
import { ROUTES } from "@/utils/constants/routes";
import {
  getStudentDirectoryPage,
  getStudentsPageData,
} from "@/features/students/action/queries";
import StudentDirectory from "@/features/students/components/StudentDirectory";
import { DeskDispatchTicker } from "@/components/layouts/DeskDispatchTicker";
import { Masthead } from "@/components/layouts/Masthead";
import { PageContainer } from "@/components/layouts/PageLayout";
import { mastheadDateline } from "@/utils/formatters";
import { unwrapQueryResult } from "@/types/action";
import { parsePageNumber } from "@/utils/listing";

type StudentPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function StudentsPage({ searchParams }: StudentPageProps) {
  const current = await getCurrentUserProfile();

  if (!current) redirect(ROUTES.SIGN_IN);

  const roleId = current.profile?.role_id;
  if (roleId !== ROLES.ADMIN && roleId !== ROLES.PIONEER) {
    redirect(ROUTES.HOME);
  }

  const params = await searchParams;
  const yearValue = firstParam(params.year);
  const rfidValue = firstParam(params.rfid);
  const [directoryResult, { courses, majors }] = await Promise.all([
    getStudentDirectoryPage({
      search: firstParam(params.q),
      year:
        yearValue && ["1st", "2nd", "3rd", "4th"].includes(yearValue)
          ? yearValue
          : "all",
      rfid:
        rfidValue === "linked" || rfidValue === "unlinked"
          ? rfidValue
          : "all",
      major: firstParam(params.major) ?? "ALL",
      page: parsePageNumber(params.page),
    }),
    getStudentsPageData(),
  ]);

  const directory = unwrapQueryResult(directoryResult);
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
            label: `Enrolled: ${directory.counts.ALL.toLocaleString()} on register`,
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

      <PageContainer className="gap-8 py-6">
        <StudentDirectory directory={directory} courses={courses} majors={majors} />
      </PageContainer>
    </div>
  );
}
