import { NewsHero } from "@/features/bulletin/components/NewsHero";
import { getBulletinPageData } from "@/features/bulletin/action/queries";
import AddNewsButton from "@/features/bulletin/components/AddNewsButton";
import NewsListing from "@/features/bulletin/components/NewsListing";
import { NewsWireTicker } from "@/features/bulletin/components/NewsWireTicker";
import { Masthead } from "@/components/layouts/Masthead";
import { mastheadDateline } from "@/utils/formatters";

export default async function NewsAndAnnouncementsPage() {
  const { contentTypes, featuredNews, news } = await getBulletinPageData();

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

      <main className="max-w-7xl mx-auto w-full px-4 sm:px-8 py-6 space-y-10">
        <section className="border-4 border-foreground bg-card press-shadow-heavy">
          {featuredNews && featuredNews.length > 0 ? (
            <NewsHero news={featuredNews[0]} />
          ) : (
            <div className="flex min-h-48 items-center justify-center border-dashed border-2 border-muted-foreground/40 bg-secondary/20 m-4">
              <div className="flex flex-col items-center gap-2 py-8 text-center">
                <div className="font-teletype text-2xs font-bold uppercase tracking-widest text-primary mb-1">
                  NO FEATURED ARTICLE
                </div>
                <p className="font-press-serif italic text-sm text-muted-foreground">
                  Published news will appear here as the featured lead article.
                </p>
              </div>
            </div>
          )}
        </section>

        <section className="space-y-6">
          <div className="border-b-4 border-foreground pb-3">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <span className="font-teletype text-xs font-bold uppercase tracking-widest text-primary block mb-0.5">
                  SCHEDULE OF DISPATCHES &amp; ADVISORIES
                </span>
                <h2 className="font-[family-name:var(--font-grotesque)] font-bold uppercase tracking-tight text-foreground leading-none text-3xl sm:text-4xl">
                  CAMPUS BULLETIN BOARD
                </h2>
              </div>
              <AddNewsButton contentTypes={contentTypes} />
            </div>
          </div>
          <NewsListing news={news} contentTypes={contentTypes} />
        </section>
      </main>
    </div>
  );
}
