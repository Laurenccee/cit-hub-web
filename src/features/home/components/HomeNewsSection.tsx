import Link from 'next/link';
import NewsCard from '@/features/bulletin/components/NewsCard';
import { NewsHero } from '@/features/bulletin/components/NewsHero';
import type { NewsItem } from '@/features/bulletin/types';

interface HomeNewsSectionProps {
    featuredNews?: NewsItem[];
    news: NewsItem[];
}

export default function HomeNewsSection({ featuredNews, news }: HomeNewsSectionProps) {
    const featured = featuredNews?.[0];
    // Mirror the front page: never repeat the lead story in the compact grid.
    const compactNews = news.filter((item) => item.id !== featured?.id).slice(0, 2);

    return (
        <section className="lg:col-span-2 flex flex-col gap-6">
            <div className="border-b-4 border-foreground pb-3">
                <div className="flex items-end justify-between gap-3">
                    <div>
                        <span className="block mb-0.5 font-teletype text-xs font-bold uppercase tracking-widest text-primary">
                            LATEST FROM THE WIRE
                        </span>
                        <h2 className="font-grotesque text-3xl sm:text-4xl font-bold uppercase tracking-tight leading-none text-foreground">
                            News &amp; Announcements
                        </h2>
                    </div>
                    <Link
                        href="/bulletin"
                        className="shrink-0 border-2 border-foreground px-3 py-1 font-teletype text-[10px] font-bold uppercase tracking-widest transition-colors hover:bg-foreground hover:text-background"
                    >
                        All dispatches →
                    </Link>
                </div>
            </div>

            {featured ? (
                <div className="border-4 border-foreground bg-card press-shadow-heavy">
                    <NewsHero news={featured} variant="rail" />
                </div>
            ) : (
                <div className="border-2 border-dashed border-foreground p-10 text-center bg-card">
                    <div className="inline-block border border-foreground px-3 py-0.5 font-teletype text-[10px] font-bold uppercase tracking-widest text-primary mb-3">
                        NO FEATURED DISPATCH
                    </div>
                    <p className="font-press-serif italic text-sm text-muted-foreground leading-snug">
                        Published news will appear here as the featured lead article.
                    </p>
                </div>
            )}

            {compactNews.length > 0 && (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    {compactNews.map((item) => (
                        <NewsCard key={item.id} news={item} />
                    ))}

                    {/* Keep the two-up row square when the wire has only one story. */}
                    {compactNews.length === 1 && (
                        <div className="flex flex-col border-2 border-dashed border-foreground bg-card">
                            <div className="flex items-center justify-between border-b-2 border-dashed border-foreground px-3 py-1.5 font-teletype text-[11px] uppercase tracking-widest text-muted-foreground">
                                <span className="font-bold">DESK 2</span>
                                <span className="text-[10px]">SLOT UNFILED</span>
                            </div>

                            <div className="flex h-44 items-center justify-center border-b-2 border-dashed border-foreground bg-secondary/40">
                                <span className="font-teletype text-[11px] uppercase tracking-widest text-muted-foreground/70">
                                    NO FURTHER WIRE PHOTO
                                </span>
                            </div>

                            <div className="flex flex-1 flex-col justify-center gap-3 p-4">
                                <div className="font-teletype text-[10px] font-bold uppercase tracking-widest text-primary">
                                    DESK 2 · NOTHING FILED
                                </div>
                                <p className="font-grotesque text-xl font-bold uppercase leading-tight tracking-tight text-foreground">
                                    The wire runs quiet
                                </p>
                                <p className="font-press-serif text-sm italic leading-relaxed text-muted-foreground">
                                    Only one bulletin dispatch is on the wire today. Earlier circulars stay on file at
                                    the bulletin desk.
                                </p>
                            </div>

                            <div className="p-4 pt-3">
                                <Link
                                    href="/bulletin"
                                    className="block w-full border-2 border-foreground py-2 text-center font-teletype text-xs font-bold uppercase tracking-widest transition-colors hover:bg-foreground hover:text-background"
                                >
                                    BROWSE THE ARCHIVE →
                                </Link>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}
