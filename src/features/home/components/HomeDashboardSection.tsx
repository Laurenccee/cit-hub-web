import ClassScheduleCard from './ClassScheduleCard';
import UpcomingEventsCard from './UpcomingEventsCard';
import { formatDayDate } from '@/utils/formatters';
import type { EventItemProps } from '../types';

interface HomeDashboardSectionProps {
    upcomingEvents: EventItemProps[];
}

export default function HomeDashboardSection({ upcomingEvents }: HomeDashboardSectionProps) {
    return (
        <section className="flex flex-col gap-6">
            <div className="border-b-4 border-foreground pb-3">
                <div className="flex items-end justify-between gap-3">
                    <div>
                        <span className="block mb-0.5 font-teletype text-xs font-bold uppercase tracking-widest text-primary">
                            STUDENT DESK
                        </span>
                        <h2 className="font-grotesque text-3xl sm:text-4xl font-bold uppercase tracking-tight leading-none text-foreground">
                            Dashboard
                        </h2>
                    </div>
                    <span className="shrink-0 border border-foreground px-2 py-0.5 font-teletype text-[10px] font-bold uppercase tracking-wider text-foreground">
                        {formatDayDate(new Date(), 'MMM').toUpperCase()}{' '}
                        {formatDayDate(new Date(), 'dd')}
                    </span>
                </div>
            </div>

            <ClassScheduleCard schedule={[]} />
            <UpcomingEventsCard events={upcomingEvents} />
        </section>
    );
}
