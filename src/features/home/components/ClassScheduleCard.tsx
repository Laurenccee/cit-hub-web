import { Clock, BookOpenCheck } from 'lucide-react';
import { ScheduleItemProps } from '../types';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PanelHeader } from '@/components/shared/PanelHeader';
import { CardEmptyState } from '@/components/shared/CardEmptyState';

function statusVariant(status: ScheduleItemProps['status']) {
    if (status === 'Cancelled') return 'destructive' as const;
    if (status === 'Ongoing') return 'default' as const;
    if (status === 'Done') return 'outline' as const;
    return 'outline' as const;
}

export default function ClassScheduleCard({ schedule = [] }: { schedule: ScheduleItemProps[] }) {
    const hasSchedule = schedule && schedule.length > 0;
    const countLabel = hasSchedule
        ? `${schedule.length} ${schedule.length === 1 ? 'Class' : 'Classes'}`
        : '0 Classes';

    return (
        <Card className="gap-0 py-0">
            <PanelHeader
                title="Today's Schedule"
                actions={
                    <Badge variant="outline" size="sm" className="border-background/50 bg-transparent text-background">
                        {countLabel}
                    </Badge>
                }
            />

            <div className="flex-1 p-3">
                {hasSchedule ? (
                    <ul className="divide-y divide-dashed divide-border">
                        {schedule.map((scheduleItem) => (
                            <li key={scheduleItem.id} className="flex items-start gap-3 py-2 first:pt-0 last:pb-0">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-foreground bg-secondary">
                                    <Clock className="h-4 w-4 text-primary" />
                                </span>

                                <div className="min-w-0 flex-1">
                                    <h4 className="truncate font-grotesque text-sm font-bold uppercase tracking-tight text-foreground">
                                        {scheduleItem.class}
                                    </h4>
                                    <p className="font-teletype text-[10px] uppercase tracking-wider text-muted-foreground">
                                        {scheduleItem.room} • {scheduleItem.type}
                                    </p>
                                    <p className="mt-0.5 font-teletype text-[10px] text-muted-foreground">
                                        {scheduleItem.startTime} – {scheduleItem.endTime}
                                    </p>
                                </div>

                                <Badge variant={statusVariant(scheduleItem.status)} size="sm" className="shrink-0">
                                    {scheduleItem.status}
                                </Badge>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <CardEmptyState
                        icon={<BookOpenCheck className="h-5 w-5" />}
                        title="No classes filed"
                        description="No class sittings are scheduled for today. Consult your syllabus for upcoming examinations."
                    />
                )}
            </div>

            <div className="border-t-2 border-foreground p-3">
                <button
                    type="button"
                    disabled={!hasSchedule}
                    className="block w-full border-2 border-foreground py-1.5 text-center font-teletype text-[10px] font-bold uppercase tracking-widest transition-colors hover:bg-foreground hover:text-background disabled:cursor-not-allowed disabled:opacity-40"
                >
                    View Full Schedule
                </button>
            </div>
        </Card>
    );
}
