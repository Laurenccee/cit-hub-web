import { NewsHero } from "@/features/bulletin/components/NewsHero";
import AddNewsButton from "@/features/bulletin/components/AddNewsButton";
import NewsListing from "@/features/bulletin/components/NewsListing";
import { NewsWireTicker } from "@/features/bulletin/components/NewsWireTicker";
import { Masthead } from "@/components/layouts/Masthead";
import { PageContainer } from "@/components/layouts/PageLayout";
import { CardEmptyState } from "@/components/shared/CardEmptyState";
import { mastheadDateline } from "@/utils/formatters";
import {
  getBulletinListingPage,
  getBulletinPageData,
  type BulletinSortOrder,
} from "@/features/bulletin/action/queries";
import { unwrapQueryResult } from "@/types/action";
import { parsePageNumber } from "@/utils/listing";

type BulletinPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function sortOrder(value: string | undefined): BulletinSortOrder {
  return value === "oldest" || value === "alphabetical" ? value : "latest";
}

export default async function NewsAndAnnouncementsPage({
  searchParams,
}: BulletinPageProps) {
  const params = await searchParams;
  const search = firstParam(params.q) ?? "";
  const contentTypeId = firstParam(params.type) ?? "";
  const selectedSort = sortOrder(firstParam(params.sort));
  const [pageData, listingResult] = await Promise.all([
    getBulletinPageData({ newsLimit: 8 }),
    getBulletinListingPage({
      search,
      contentTypeId,
      sort: selectedSort,
      page: parsePageNumber(params.page),
    }),
  ]);
  const listing = unwrapQueryResult(listingResult);
  const { contentTypes, featuredNews, news } = pageData;

  const todayFormatted = mastheadDateline();

  return (
    <div className="flex flex-col">
      <NewsWireTicker news={news} />

      <Masthead
        title="The CIT Chronicle"
        tagline="Forging Technology & Innovation Since 1928"
        topLeft="News & Announcements"
        topCenter="Aklan State University - College of Industrial Technology"
        topRight="Bulletin Archive"
        left="Vol. XXXVI • Tech Forge Publication Folio 02"
        center="Official News & Announcements of the CIT"
        right={todayFormatted}
      />

      <PageContainer className="gap-10 py-6">
        {featuredNews && featuredNews.length > 0 ? (
          <section className="border-4 border-foreground bg-card press-shadow-heavy">
            <NewsHero news={featuredNews[0]} />
          </section>
        ) : (
          <CardEmptyState
            title="No featured article"
            description="Published news will appear here as the featured lead article."
          />
        )}

        <section className="space-y-6">
          <div className="border-b-4 border-foreground pb-3">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <span className="font-teletype text-xs font-bold uppercase tracking-widest text-primary block mb-0.5">
                  SCHEDULE OF DISPATCHES &amp; ADVISORIES
                </span>
                <h2 className="font-grotesque font-bold uppercase tracking-tight text-foreground leading-none text-3xl sm:text-4xl">
                  CAMPUS BULLETIN BOARD
                </h2>
              </div>
              <AddNewsButton contentTypes={contentTypes} />
            </div>
          </div>
          <NewsListing
            news={listing.items}
            contentTypes={contentTypes}
            total={listing.total}
            page={listing.page}
            pageCount={listing.pageCount}
            search={search}
            contentTypeId={contentTypeId}
            sortOrder={selectedSort}
          />
        </section>
      </PageContainer>
    </div>
  );
}
