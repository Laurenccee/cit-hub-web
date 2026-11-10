import { NewsHero } from "@/features/bulletin/components/NewsHero";
import { getBulletinPageData } from "@/features/bulletin/action/queries";
import AddNewsButton from "@/features/bulletin/components/AddNewsButton";
import NewsListing from "@/features/bulletin/components/NewsListing";
import { NewsWireTicker } from "@/features/bulletin/components/NewsWireTicker";

export default async function NewsAndAnnouncementsPage() {
  const { contentTypes, featuredNews, news } = await getBulletinPageData();

  const todayFormatted = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).toUpperCase();

  return (
    <div className="flex flex-col">
      <NewsWireTicker news={news} />

      <header className="max-w-7xl mx-auto w-full px-4 sm:px-8 pt-5 pb-2">
        <div className="flex justify-between items-center text-[11px] font-teletype tracking-widest uppercase border-b border-foreground pb-1 mb-2 text-muted-foreground">
          <div>CIT HUB</div>
          <div className="font-bold text-primary hidden sm:block">
            AKLAN STATE UNIVERSITY — COLLEGE OF INDUSTRIAL TECHNOLOGY
          </div>
          <div>BULETTIN</div>
        </div>

        <div className="text-center py-2 border-b-4 border-foreground">
          <div className="flex items-center justify-center gap-3 mb-1">
            <span className="h-0.5 bg-foreground w-16 hidden sm:block" />
            <span className="font-teletype text-xs uppercase tracking-[0.3em] text-primary font-bold">
              FORGING INNOVATION &amp; TECHNOLOGY
            </span>
            <span className="h-0.5 bg-foreground w-16 hidden sm:block" />
          </div>
          <h1 className="text-6xl sm:text-7xl md:text-8xl lg:text-9xl font-grotesque font-bold uppercase tracking-tight text-foreground leading-none my-0">
            The CIT Chronicle
          </h1>
          <div className="flex items-center justify-between text-xs font-teletype uppercase mt-2 pt-1 border-t border-foreground text-muted-foreground">
            <span>Tech Forge Publication</span>
            <span className="font-bold tracking-wider text-primary hidden sm:block">
              CAMPUS EVENTS, TECHNICAL EXPOS &amp; ACADEMIC ARTICLES
            </span>
            <span>{todayFormatted}</span>
          </div>
        </div>
      </header>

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

