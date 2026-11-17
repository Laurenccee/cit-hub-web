import Link from 'next/link';
import { CalendarX } from 'lucide-react';
import { EventItemProps } from '../types';
import { formatDayDate } from '@/utils/formatters';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PanelHeader } from '@/components/shared/PanelHeader';
import { CardEmptyState } from '@/components/shared/CardEmptyState';

export default function UpcomingEventsCard({ events = [] }: { events: EventItemProps[] }) {
    const hasEvents = events && events.length > 0;
    const currentMonth = new Date()
        .toLocaleDateString('en-US', { month: 'long' })
        .toUpperCase();

    return (
        <Card className="gap-0 py-0">
            <PanelHeader
                title="Upcoming Events"
                actions={
                    <Badge variant="outline" size="sm" className="border-background/50 bg-transparent text-background">
                        {currentMonth}
                    </Badge>
                }
            />

            <div className="flex-1 p-3">
                {hasEvents ? (
                    <ul className="divide-y divide-dashed divide-border">
                        {events.slice(0, 5).map((event) => (
                            <li key={event.id}>
                                <Link
                                    href={`/events/${event.slug}`}
                                    className="group flex items-start gap-3 py-2 first:pt-0 last:pb-0"
                                >
                                    <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center border-2 border-foreground bg-secondary transition-colors group-hover:bg-accent">
                                        <span className="font-teletype text-[8px] font-bold uppercase tracking-wider text-primary">
                                            {formatDayDate(event.date, 'MMM')}
                                        </span>
                                        <span className="font-grotesque text-lg font-bold leading-none text-foreground">
                                            {formatDayDate(event.date, 'dd')}
                                        </span>
                                    </span>

                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate font-grotesque text-sm font-bold uppercase tracking-tight text-foreground transition-colors group-hover:text-primary">
                                            {event.title}
                                        </span>
                                        <span className="mt-0.5 block truncate font-press-serif text-xs italic text-muted-foreground">
                                            {event.description || 'Campus assembly — see dispatch for details.'}
                                        </span>
                                        <span className="mt-0.5 block font-teletype text-[9px] uppercase tracking-wider text-muted-foreground">
                                            {event.startTime}
                                        </span>
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <CardEmptyState
                        icon={<CalendarX className="h-5 w-5" />}
                        title="No events filed"
                        description="Check back later for university assemblies, athletic meets, and departmental updates."
                    />
                )}
            </div>

            <div className="border-t-2 border-foreground p-3">
                <Button asChild variant="outline" className="w-full">
                    <Link href="/events">View all events</Link>
                </Button>
            </div>
        </Card>
    );
}
