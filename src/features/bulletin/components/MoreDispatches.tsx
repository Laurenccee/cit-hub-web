import Link from 'next/link';
import { Newspaper } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { PanelHeader } from '@/components/shared/PanelHeader';
import { CardEmptyState } from '@/components/shared/CardEmptyState';
import { formatDayDate } from '@/utils/formatters';
import type { NewsItem } from '../types';
import { getNewsCategoryLabel, getNewsHref } from '../utils';

/** Sidebar list of the other published dispatches, same desk first. */
export function MoreDispatches({ news }: { news: NewsItem[] }) {
    return (
        <Card className="gap-0 py-0 press-shadow">
            <PanelHeader
                title="More from the bulletin"
                subtitle={news.length ? `${news.length} dispatches on file` : undefined}
            />
            <CardContent className="p-3">
                {news.length > 0 ? (
                    <ul className="flex flex-col divide-y divide-foreground/20">
                        {news.map((item) => (
                            <li key={item.id} className="py-2 first:pt-0 last:pb-0">
                                <Link
                                    href={getNewsHref(item)}
                                    className="group flex flex-col gap-1"
                                >
                                    <span className="flex flex-wrap items-center gap-2 font-teletype text-[10px] font-bold uppercase tracking-label-wider text-muted-foreground">
                                        <span className="bg-secondary px-1.5 py-0.5 text-foreground">
                                            {getNewsCategoryLabel(item)}
                                        </span>
                                        {formatDayDate(item.created_at).toUpperCase()}
                                    </span>
                                    <span className="font-grotesque text-sm font-bold uppercase leading-tight tracking-wide text-foreground transition-colors group-hover:text-primary">
                                        {item.title}
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <CardEmptyState
                        icon={<Newspaper className="h-6 w-6" />}
                        title="No other dispatches yet"
                        description="More bulletin entries will be listed here once published."
                    />
                )}
            </CardContent>
        </Card>
    );
}
