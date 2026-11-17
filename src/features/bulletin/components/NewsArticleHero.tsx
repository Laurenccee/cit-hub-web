import type { ReactNode } from 'react';
import Image from 'next/image';
import { CalendarDays, Hash, History, PenLine } from 'lucide-react';
import { formatDate, formatDayDate } from '@/utils/formatters';
import type { NewsItem } from '../types';
import { getNewsCategoryLabel } from '../utils';
import EditNewsButton from './EditNewsButton';

function MetaCell({
    label,
    icon,
    children,
}: {
    label: string;
    icon: ReactNode;
    children: ReactNode;
}) {
    return (
        <div className="min-w-0 px-4 py-3">
            <p className="font-teletype text-micro font-bold uppercase tracking-label-wider text-muted-foreground">
                {label}
            </p>
            <div className="mt-1 flex min-w-0 items-center gap-1.5 font-teletype text-xs font-bold uppercase tracking-label-wide text-foreground">
                {icon}
                <span className="min-w-0 truncate leading-tight">{children}</span>
            </div>
        </div>
    );
}

/**
 * The dispatch front page: slug banner with the desk and wire reference, the
 * headline and byline rule, the press photograph, and a dateline strip.
 */
export function NewsArticleHero({ article }: { article: NewsItem }) {
    const category = getNewsCategoryLabel(article);
    const reference = article.id.slice(0, 8).toUpperCase();

    return (
        <section className="border-4 border-foreground bg-card press-shadow-heavy">
            {/* SLUG BANNER */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-foreground bg-foreground px-4 py-2 text-background">
                <div className="flex min-w-0 items-center gap-2">
                    <span className="shrink-0 bg-primary px-2 py-0.5 font-teletype text-micro font-bold uppercase tracking-label-wider text-primary-foreground">
                        Article
                    </span>
                    <span className="truncate font-teletype text-micro font-bold uppercase tracking-label-wider text-background/80">
                        {category}
                    </span>
                </div>
                <div className="flex items-center gap-3">
                    <span className="font-teletype text-micro uppercase tracking-label-wider text-background/70">
                        Wire ref #{reference}
                    </span>
                    <EditNewsButton news={article} variant="press" className="border-2 border-foreground bg-card text-foreground hover:bg-primary hover:text-primary-foreground text-[10px] py-1 px-2.5 font-bold uppercase tracking-wider" />
                </div>
            </div>

            <div className="flex flex-col gap-4 p-4 sm:p-6">
                {/* HEADLINE */}
                <h1 className="font-grotesque text-3xl font-bold uppercase leading-[0.95] tracking-tight text-foreground sm:text-4xl md:text-5xl">
                    {article.title}
                </h1>

                {/* BYLINE RULE */}
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b-2 border-foreground pb-3 font-teletype text-micro uppercase tracking-label-wider text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                        <PenLine className="h-3 w-3 shrink-0" />
                        Special article from the campus press bureau
                    </span>
                    <span className="ml-auto font-bold text-foreground">
                        {formatDayDate(article.created_at).toUpperCase()}
                    </span>
                </div>

                {/* PRESS PHOTOGRAPH */}
                {article.image_url ? (
                    <figure className="border-2 border-foreground bg-foreground p-1">
                        <div className="relative h-60 w-full overflow-hidden sm:h-96">
                            <Image
                                src={article.image_url}
                                alt={article.image_alt || article.title}
                                fill
                                priority
                                className="object-cover grayscale contrast-125"
                                sizes="(max-width: 1024px) 100vw, 60vw"
                            />
                            <div className="press-halftone pointer-events-none absolute inset-0 opacity-40" />
                        </div>
                        <figcaption className="flex flex-col justify-between gap-1 border-t-2 border-foreground bg-secondary p-2 font-teletype text-[11px] sm:flex-row sm:items-center">
                            <span className="font-press-serif text-xs italic text-foreground">
                                FIGURE 1 — {article.image_alt || article.title}
                            </span>
                            <span className="shrink-0 font-bold uppercase text-primary">
                                Wire photo #{article.id.slice(0, 6).toUpperCase()}
                            </span>
                        </figcaption>
                    </figure>
                ) : (
                    <div className="flex min-h-32 items-center justify-center border-2 border-dashed border-foreground/40 bg-secondary/20">
                        <span className="font-teletype text-micro uppercase tracking-label-wider text-muted-foreground">
                            No wire photo on file
                        </span>
                    </div>
                )}
            </div>

            {/* DATELINE STRIP */}
            <div className="grid divide-y-2 divide-foreground border-t-2 border-foreground sm:grid-cols-3 sm:divide-x-2 sm:divide-y-0">
                <MetaCell
                    label="Issued"
                    icon={<CalendarDays className="h-3.5 w-3.5 shrink-0 text-primary" />}
                >
                    {formatDate(article.created_at)}
                </MetaCell>
                <MetaCell
                    label="Last revised"
                    icon={<History className="h-3.5 w-3.5 shrink-0 text-primary" />}
                >
                    {article.updated_at ? formatDate(article.updated_at) : "Original filing"}
                </MetaCell>
                <MetaCell
                    label="Reference"
                    icon={<Hash className="h-3.5 w-3.5 shrink-0 text-primary" />}
                >
                    {reference}
                </MetaCell>
            </div>
        </section>
    );
}
