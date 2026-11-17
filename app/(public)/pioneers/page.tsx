import PioneerDirectory from "@/features/students/components/PioneerDirectory";
import { getPioneerCorps } from "@/features/students/action/queries";
import { DeskDispatchTicker } from "@/components/layouts/DeskDispatchTicker";
import { Masthead } from "@/components/layouts/Masthead";
import { academicYearLabel, mastheadDateline } from "@/utils/formatters";

// The register is read with the service client, which does not touch cookies,
// so the route has to opt out of static prerendering to stay live.
export const dynamic = "force-dynamic";

export default async function PioneersPage() {
  const { success, data } = await getPioneerCorps();

  const corps = success && data ? data : [];
  const todayFormatted = mastheadDateline();
  const academicYear = academicYearLabel();

  return (
    <div className="flex flex-col">
      {/* SENATE DISPATCH WIRE */}
      <DeskDispatchTicker
        headline="Student Government Senate & Pioneer Guild Directory • The Pioneers Ledger"
        transmission="Pioneers-Roll/Reg-03"
        chips={[
          { label: "Accreditation: Senate Council Certified" },
          {
            label: `Pioneers on register: ${corps.length.toLocaleString()}`,
            strong: true,
          },
        ]}
      />

      <Masthead
        title="The Pioneers Ledger"
        tagline="Forging Technology & Innovation Since 1928"
        topLeft="Pioneer Corps & Student Officers"
        topCenter="Aklan State University - College of Industrial Technology"
        topRight="Senate Archive"
        left="Vol. XXXVI • Senate Folio 21"
        center="Official Student Council Senate & Pioneer Guild Records"
        right={todayFormatted}
      />

      <div className="mx-auto w-full max-w-7xl space-y-8 px-4 py-6 sm:px-8">
        <PioneerDirectory pioneers={corps} academicYear={academicYear} />
      </div>
    </div>
  );
}
