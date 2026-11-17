import PersonnelDirectory from "@/features/personnel/components/PersonnelDirectory";
import { DeskDispatchTicker } from "@/components/layouts/DeskDispatchTicker";
import {
  getPersonnel,
  getPersonnelPageData,
} from "@/features/personnel/action/queries";
import { Masthead } from "@/components/layouts/Masthead";
import { mastheadDateline } from "@/utils/formatters";

export default async function PersonnelPage() {
  const [{ ranks, designations }, { success, data: personnel }] =
    await Promise.all([getPersonnelPageData(), getPersonnel()]);

  const roster = success && personnel ? personnel : [];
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

      <div className="mx-auto w-full max-w-7xl space-y-8 px-4 py-6 sm:px-8">
        <PersonnelDirectory
          personnel={roster}
          ranks={ranks}
          designations={designations}
        />
      </div>
    </div>
  );
}
