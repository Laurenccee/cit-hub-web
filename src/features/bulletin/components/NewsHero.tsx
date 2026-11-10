'use client';

import Image from 'next/image';
import Link from 'next/link';
import { formatDayDate } from '@/utils/formatters';
import type { NewsItem } from '../types';
import { getNewsExcerpt, getNewsCategoryLabel, getNewsHref } from '../utils';

interface NewsHeroProps {
    news: NewsItem;
}

export function NewsHero({ news }: NewsHeroProps) {
    const categoryLabel = getNewsCategoryLabel(news);
    const excerpt = getNewsExcerpt(news);
    const href = getNewsHref(news);

    return (
        <article className="flex flex-col w-full">
            {/* Top lead banner */}
            <div className="flex items-center justify-between bg-foreground text-background px-4 py-2 font-[family-name:var(--font-teletype)] text-xs uppercase tracking-widest font-bold">
                <span className="flex items-center gap-2">
                    <span className="bg-primary px-1.5 py-0.5 text-primary-foreground text-[10px]">
                        TOP LEAD
                    </span>
                    <span>FEATURED DISPATCH · {categoryLabel.toUpperCase()}</span>
                </span>
                <span className="text-background/70 text-[10px] hidden sm:inline">WIRE RELAY: PRIORITY 1-A</span>
            </div>

            <div className="flex flex-col p-6 sm:p-8 lg:p-10 gap-6">
                {/* Headline */}
                <h2 className="font-[family-name:var(--font-grotesque)] font-bold uppercase tracking-tight text-foreground leading-[0.92] text-3xl sm:text-5xl md:text-6xl hover:text-primary transition-colors">
                    <Link href={href}>{news.title}</Link>
                </h2>

                {/* Byline */}
                <div className="flex flex-wrap items-baseline gap-3 pb-3 border-b-2 border-foreground text-xs font-[family-name:var(--font-teletype)] text-muted-foreground">
                    <span className="bg-primary text-primary-foreground px-2 py-0.5 font-bold uppercase text-[10px]">
                        {categoryLabel.toUpperCase()}
                    </span>
                    <span>SPECIAL DESPATCH FROM CAMPUS BUREAU</span>
                    <span className="ml-auto font-bold text-foreground">
                        {formatDayDate(news.created_at).toUpperCase()}
                    </span>
                </div>

                {/* Body Content */}
                {news.image_url ? (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                        {/* Left: Image with halftone and caption */}
                        <div className="lg:col-span-7 flex flex-col">
                            <div className="relative border-2 border-foreground bg-foreground p-1">
                                <div className="relative h-64 sm:h-96 w-full overflow-hidden filter grayscale contrast-125">
                                    <Image
                                        src={news.image_url}
                                        alt={news.image_alt ?? news.title}
                                        fill
                                        priority
                                        className="object-cover"
                                        sizes="(max-width: 1024px) 100vw, 60vw"
                                    />
                                    <div className="absolute inset-0 press-halftone mix-blend-multiply opacity-40 pointer-events-none" />
                                </div>
                                <div className="bg-secondary text-foreground font-[family-name:var(--font-teletype)] text-[11px] p-2 border-t-2 border-foreground flex flex-col sm:flex-row justify-between items-start sm:items-center gap-1">
                                    <span className="font-[family-name:var(--font-press-serif)] italic text-xs">
                                        FIGURE 1 — Official dispatch press photography for record archival.
                                    </span>
                                    <span className="font-[family-name:var(--font-teletype)] font-bold text-primary text-[10px] uppercase">
                                        WIRE PHOTO #{news.id.slice(0, 6).toUpperCase()}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Right: Editorial running copy */}
                        <div className="lg:col-span-5 flex flex-col justify-between self-stretch gap-5">
                            <p className="font-[family-name:var(--font-press-serif)] text-[15px] leading-relaxed text-foreground press-drop-cap">
                                {excerpt}
                            </p>

                            <div className="border-l-4 border-primary pl-3 py-2 bg-accent text-xs font-[family-name:var(--font-teletype)] text-foreground tracking-wide">
                                “OFFICIAL DESPATCH ARCHIVED VIA CIT CHRONICLE PRESS BUREAU PURSUANT TO ACADEMIC RECORD ORDINANCES.”
                            </div>

                            <div className="pt-4 border-t-2 border-foreground flex flex-wrap items-center justify-between gap-4 font-[family-name:var(--font-teletype)] text-xs mt-auto">
                                <Link
                                    href={href}
                                    className="bg-primary hover:bg-primary/90 text-primary-foreground px-5 py-2.5 font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors text-xs"
                                >
                                    READ FULL DISPATCH
                                </Link>
                                <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                                    SLUG: #{news.id.slice(0, 8).toUpperCase()}
                                </span>
                            </div>
                        </div>
                    </div>
                ) : (
                    /* Fallback when no image is uploaded */
                    <div className="flex flex-col gap-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-[15px] leading-relaxed text-foreground font-[family-name:var(--font-press-serif)]">
                            <p className="press-drop-cap text-justify leading-relaxed">
                                {excerpt}
                            </p>
                            <div className="flex flex-col justify-between gap-4">
                                <p className="text-justify leading-relaxed">
                                    {news.content && news.content !== excerpt
                                        ? news.content.slice(0, 320) + "..."
                                        : "Full circular dispatches and archival entries are certified through the campus teletype relay."}
                                </p>
                                <div className="border-l-4 border-primary pl-3 py-2 bg-accent text-xs font-[family-name:var(--font-teletype)] text-foreground tracking-wide">
                                    “OFFICIAL DESPATCH ARCHIVED VIA CIT CHRONICLE PRESS BUREAU PURSUANT TO ACADEMIC RECORD ORDINANCES.”
                                </div>
                            </div>
                        </div>

                        <div className="pt-4 border-t-2 border-foreground flex flex-wrap items-center justify-between gap-4 font-[family-name:var(--font-teletype)] text-xs">
                            <Link
                                href={href}
                                className="bg-primary hover:bg-primary/90 text-primary-foreground px-5 py-2.5 font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors text-xs"
                            >
                                READ FULL DISPATCH
                            </Link>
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
