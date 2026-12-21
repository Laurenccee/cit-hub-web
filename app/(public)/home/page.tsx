import { getBulletinPageData } from '@/features/bulletin/action/queries';
import { NewsWireTicker } from '@/features/bulletin/components/NewsWireTicker';
import { GetUpcomingEvents } from '@/features/events/action/queries';
import { unwrapQueryResult } from '@/types/action';
import HomeDashboardSection from '@/features/home/components/HomeDashboardSection';
import HomeNewsSection from '@/features/home/components/HomeNewsSection';
import { UPCOMING_EVENTS_LIMIT, getUpcomingEvents } from '@/features/home/utils';
import Link from 'next/link';
import { PageContainer } from '@/components/layouts/PageLayout';
import { Button } from '@/components/ui/button';

// The home page shows a featured story plus the two newest.
const HOME_NEWS_LIMIT = 2;

export default async function HomePage() {
    const [{ featuredNews, news }, eventsResult] = await Promise.all([
        getBulletinPageData({ newsLimit: HOME_NEWS_LIMIT }),
        GetUpcomingEvents(UPCOMING_EVENTS_LIMIT),
    ]);
    const events = unwrapQueryResult(eventsResult);

    // The wire ticker needs every dispatch, not just the front-page two, and
    // the featured story may also appear in the news list.
    const tickerNews = [
        ...(featuredNews ?? []),
        ...news.filter((item) => !featuredNews?.some((f) => f.id === item.id)),
    ];

    return (
        <div className="flex flex-col">
            <NewsWireTicker news={tickerNews} />
            <PageContainer className="gap-8 py-6">
                <section className="border-2 border-foreground bg-card">
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-foreground px-3 py-1.5 text-background font-teletype text-label uppercase tracking-widest font-bold">
                        <span className="flex items-center gap-2">
                            <span className="bg-primary px-1.5 py-0.5 text-primary-foreground text-2xs">
                                STUDENT DESK
                            </span>
                            <span>WELCOME CIT STUDENTS</span>
                        </span>
                        <span className="text-background/70 text-2xs">
                            ACADEMIC OVERVIEW • CIT PIONEER HUB
                        </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                        <p className="max-w-2xl font-press-serif text-sm italic text-muted-foreground">
                            Your front-page digest of campus dispatches, upcoming conclaves, and the day&apos;s class schedule.
                        </p>
                        <Button asChild variant="outline" size="sm">
                            <Link href="/bulletin">Read the full bulletin →</Link>
                        </Button>
                    </div>
                </section>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <HomeNewsSection featuredNews={featuredNews} news={news} />
                    <HomeDashboardSection upcomingEvents={getUpcomingEvents(events)} />
                </div>
            </PageContainer>
        </div>
    );
}
