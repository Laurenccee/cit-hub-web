'use client';

import Image from 'next/image';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { formatDayDate } from '@/utils/formatters';
import type { NewsItem } from '../types';
import { getNewsExcerpt, getNewsCategoryLabel, getNewsHref } from '../utils';
import EditNewsButton from './EditNewsButton';

interface NewsHeroProps {
    news: NewsItem;
    /**
     * `page` is the full-width broadsheet lead used by the bulletin.
     * `rail` stacks the image above the copy so the lead still reads as a
     * front-page story inside a narrow column (home dashboard).
     */
    variant?: 'page' | 'rail';
}

const ARCHIVE_NOTE =
    '“OFFICIAL DESPATCH ARCHIVED VIA CIT CHRONICLE PRESS BUREAU PURSUANT TO ACADEMIC RECORD ORDINANCES.”';

export function NewsHero({ news, variant = 'page' }: NewsHeroProps) {
    const categoryLabel = getNewsCategoryLabel(news);
    const excerpt = getNewsExcerpt(news);
    const href = getNewsHref(news);
    const isRail = variant === 'rail';

    return (
        <article className="flex flex-col w-full">
            {/* Top lead banner */}
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 bg-foreground text-background px-4 py-2 font-teletype text-xs uppercase tracking-widest font-bold">
                <span className="flex items-center gap-2">
                    <span className="bg-primary px-1.5 py-0.5 text-primary-foreground text-[10px]">
                        TOP LEAD
                    </span>
                    <span>FEATURED ARTICLE · {categoryLabel.toUpperCase()}</span>
                </span>
                <span className="text-background/70 text-[10px] hidden sm:inline">
                    WIRE RELAY: PRIORITY 1-A
                </span>
            </div>

            <div
                className={cn(
                    'flex flex-col',
                    isRail ? 'gap-4 p-4 sm:p-5' : 'p-6 sm:p-8 lg:p-10 gap-6',
                )}
            >
                {/* Headline */}
                <h2
                    className={cn(
                        'font-grotesque font-bold uppercase tracking-tight text-foreground hover:text-primary transition-colors',
                        isRail
                            ? 'text-[2rem] sm:text-4xl leading-[0.95]'
                            : 'text-3xl sm:text-5xl md:text-6xl leading-[0.92]',
                    )}
                >
                    <Link href={href}>{news.title}</Link>
                </h2>

                {/* Byline */}
                <div className="flex flex-wrap items-baseline gap-3 border-b-2 border-foreground pb-3 font-teletype text-xs text-muted-foreground">
                    <span className="bg-primary px-2 py-0.5 text-[10px] font-bold uppercase text-primary-foreground">
                        {categoryLabel.toUpperCase()}
                    </span>
                    <span className="text-[11px]">SPECIAL DESPATCH FROM CAMPUS BUREAU</span>
                    <span className="ml-auto text-[11px] font-bold text-foreground">
                        {formatDayDate(news.created_at).toUpperCase()}
                    </span>
                </div>

                {isRail ? (
                    <>
                        {news.image_url && (
                            <div className="relative border-2 border-foreground bg-foreground p-1">
                                <div className="relative h-52 sm:h-64 w-full overflow-hidden filter grayscale contrast-125">
                                    <Image
                                        src={news.image_url}
                                        alt={news.image_alt || news.title}
                                        fill
                                        priority
                                        className="object-cover"
                                        sizes="(max-width: 1024px) 100vw, 60vw"
                                    />
                                    <div className="absolute inset-0 press-halftone mix-blend-multiply opacity-40 pointer-events-none" />
                                </div>
                                <div className="flex flex-wrap items-center justify-between gap-1 border-t-2 border-foreground bg-secondary p-2 font-teletype text-[11px]">
                                    <span className="font-press-serif text-xs italic text-foreground">
                                        FIGURE 1 — Official Article press photography for record archival.
                                    </span>
                                    <span className="text-[10px] font-bold uppercase text-primary">
                                        WIRE PHOTO #{news.id.slice(0, 6).toUpperCase()}
                                    </span>
                                </div>
                            </div>
                        )}

                        <p className="font-press-serif text-[15px] leading-relaxed text-foreground">
                            {excerpt}
                        </p>

                        <div className="border-l-4 border-primary bg-accent py-2 pl-3 font-teletype text-xs tracking-wide text-foreground">
                            {ARCHIVE_NOTE}
                        </div>

                        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t-2 border-foreground pt-3 font-teletype text-xs">
                            <div className="flex flex-wrap items-center gap-2">
                                <Link
                                    href={href}
                                    className="flex items-center gap-1.5 bg-primary px-4 py-2 text-xs font-bold uppercase tracking-wider text-primary-foreground transition-colors hover:bg-primary/90"
                                >
                                    READ FULL ARTICLE
                                </Link>
                                <EditNewsButton news={news} variant="press" />
                            </div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                                SLUG: #{news.id.slice(0, 8).toUpperCase()}
                            </span>
                        </div>
                    </>
                ) : news.image_url ? (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                        {/* Left: Image with halftone and caption */}
                        <div className="lg:col-span-7 flex flex-col">
                            <div className="relative border-2 border-foreground bg-foreground p-1">
                                <div className="relative h-64 sm:h-96 w-full overflow-hidden filter grayscale contrast-125">
                                    <Image
                                        src={news.image_url}
                                        alt={news.image_alt || news.title}
                                        fill
                                        priority
                                        className="object-cover"
                                        sizes="(max-width: 1024px) 100vw, 60vw"
                                    />
                                    <div className="absolute inset-0 press-halftone mix-blend-multiply opacity-40 pointer-events-none" />
                                </div>
                                <div className="bg-secondary text-foreground font-teletype text-[11px] p-2 border-t-2 border-foreground flex flex-col sm:flex-row justify-between items-start sm:items-center gap-1">
                                    <span className="font-press-serif italic text-xs">
                                        FIGURE 1 — Official article press photography for record archival.
                                    </span>
                                    <span className="font-teletype font-bold text-primary text-[10px] uppercase">
                                        WIRE PHOTO #{news.id.slice(0, 6).toUpperCase()}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Right: Editorial running copy */}
                        <div className="lg:col-span-5 flex flex-col justify-between self-stretch gap-5">
                            <p className="font-press-serif text-[15px] leading-relaxed text-foreground press-drop-cap">
                                {excerpt}
                            </p>

                            <div className="border-l-4 border-primary pl-3 py-2 bg-accent text-xs font-teletype text-foreground tracking-wide">
                                {ARCHIVE_NOTE}
                            </div>

                            <div className="pt-4 border-t-2 border-foreground flex flex-wrap items-center justify-between gap-4 font-teletype text-xs mt-auto">
                                <div className="flex flex-wrap items-center gap-2">
                                    <Link
                                        href={href}
                                        className="bg-primary hover:bg-primary/90 text-primary-foreground px-5 py-2.5 font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors text-xs"
                                    >
                                        READ FULL ARTICLE
                                    </Link>
                                    <EditNewsButton news={news} variant="press" />
                                </div>
                                <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                                    SLUG: #{news.id.slice(0, 8).toUpperCase()}
                                </span>
                            </div>
                        </div>
                    </div>
                ) : (
                    /* Fallback when no image is uploaded */
                    <div className="flex flex-col gap-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-[15px] leading-relaxed text-foreground font-press-serif">
                            <p className="press-drop-cap text-justify leading-relaxed">
                                {excerpt}
                            </p>
                            <div className="flex flex-col justify-between gap-4">
                                <p className="text-justify leading-relaxed">
                                    {news.content && news.content !== excerpt
                                        ? news.content.slice(0, 320) + '...'
                                        : 'Full circular article and archival entries are certified through the campus teletype relay.'}
                                </p>
                                <div className="border-l-4 border-primary pl-3 py-2 bg-accent text-xs font-teletype text-foreground tracking-wide">
                                    {ARCHIVE_NOTE}
                                </div>
                            </div>
                        </div>

                        <div className="pt-4 border-t-2 border-foreground flex flex-wrap items-center justify-between gap-4 font-teletype text-xs">
                            <div className="flex flex-wrap items-center gap-2">
                                <Link
                                    href={href}
                                    className="bg-primary hover:bg-primary/90 text-primary-foreground px-5 py-2.5 font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors text-xs"
                                >
                                    READ FULL Article
                                </Link>
                                <EditNewsButton news={news} variant="press" />
                            </div>
                            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                                SLUG: #{news.id.slice(0, 8).toUpperCase()}
                            </span>
                        </div>
                    </div>
                )}
            </div>
        </article>
    );
}
