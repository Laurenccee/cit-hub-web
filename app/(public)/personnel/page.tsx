import PersonnelDirectory from "@/features/personnel/components/PersonnelDirectory";
import { DeskDispatchTicker } from "@/components/layouts/DeskDispatchTicker";
import {
  getPersonnel,
  getPersonnelPageData,
} from "@/features/personnel/action/queries";
import { Masthead } from "@/components/layouts/Masthead";
import { PageContainer } from "@/components/layouts/PageLayout";
import { mastheadDateline } from "@/utils/formatters";
import { unwrapQueryResult } from "@/types/action";

export default async function PersonnelPage() {
  const [pageData, personnelResult] = await Promise.all([
    getPersonnelPageData(),
    getPersonnel(),
  ]);

  const { ranks, designations } = pageData;
  const roster = unwrapQueryResult(personnelResult);
  const todayFormatted = mastheadDateline();

  return (
    <div className="flex flex-col">
      {/* SENATE DISPATCH WIRE */}
      <DeskDispatchTicker
        headline="Official Register of Professorial Chairs • The Faculty Gazette"
        transmission="Faculty-Roll/Reg-02"
        chips={[
          { label: "Accreditation: Senate Council Certified" },
          {
            label: `Active chairs: ${roster.length.toLocaleString()} registered`,
            strong: true,
          },
        ]}
      />

      <Masthead
        title="The Faculty Records"
        tagline="Forging Technology & Innovation Since 1928"
        topLeft="Faculty, Chairs & Administrators"
        topCenter="Aklan State University - College of Industrial Technology"
        topRight="Personnel Archive"
        left="Vol. XXXVI • Faculty Folio 05"
        center="Official Faculty, and Administrative Records of the CIT"
        right={todayFormatted}
      />

      <PageContainer className="gap-8 py-6">
        <PersonnelDirectory
          personnel={roster}
          ranks={ranks}
          designations={designations}
        />
      </PageContainer>
    </div>
  );
}
