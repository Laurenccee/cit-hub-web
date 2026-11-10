'use client';
import Image from 'next/image';
import Link from 'next/link';
import { formatDayDate } from '@/utils/formatters';
import { NewsCardProps } from '../types';
import { getNewsCategoryLabel, getNewsExcerpt, getNewsHref } from '../utils';

export default function NewsCard({ news, priority = false }: NewsCardProps) {
    const categoryLabel = getNewsCategoryLabel(news);
    const excerpt = getNewsExcerpt(news);
    const href = getNewsHref(news);

    return (
        <article className="border-2 border-foreground bg-card flex flex-col justify-between press-shadow">
            {/* Date slug banner */}
            <div className="bg-foreground text-background px-3 py-1.5 flex items-center justify-between font-[family-name:var(--font-teletype)] text-[11px] border-b-2 border-foreground">
                <span className="font-bold tracking-widest text-primary bg-card px-1.5 py-0.5 text-[10px]">
                    {formatDayDate(news.created_at).toUpperCase()}
                </span>
                <span className="tracking-widest text-background/80 text-[10px] uppercase">
                    CAMPUS WIRE
                </span>
            </div>

            {/* Image */}
            <div className="relative h-44 border-b-2 border-foreground bg-foreground overflow-hidden">
                {news.image_url ? (
                    <>
                        <Image
                            src={news.image_url}
                            alt={news.image_alt ?? news.title}
                            fill
                            priority={priority}
                            className="object-cover filter grayscale contrast-125"
                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        />
                        <div className="absolute inset-0 press-halftone opacity-40 pointer-events-none" />
                    </>
                ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                        <span className="font-[family-name:var(--font-teletype)] text-[11px] uppercase tracking-widest text-background/50">
                            NO WIRE PHOTO
                        </span>
                    </div>
                )}
            </div>

            {/* Body */}
            <div className="flex flex-col flex-1 p-4 gap-3">
                {/* Dispatch label */}
                <div className="font-[family-name:var(--font-teletype)] text-[10px] font-bold text-primary uppercase tracking-widest">
                    DESPATCH: {categoryLabel.toUpperCase()}
                </div>

                {/* Headline */}
                <h4 className="font-[family-name:var(--font-grotesque)] font-bold text-xl uppercase tracking-tight text-foreground leading-tight hover:text-primary transition-colors">
                    {news.title}
                </h4>

                {/* Excerpt */}
                <p className="font-[family-name:var(--font-press-serif)] text-sm leading-relaxed text-foreground line-clamp-3 flex-1">
                    {excerpt}
                </p>

                {/* Meta strip */}
                <div className="border-t border-b border-foreground py-2 text-xs font-[family-name:var(--font-teletype)] space-y-1 bg-secondary/40 px-2 -mx-4">
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">TYPE:</span>
                        <span className="font-bold text-foreground">{categoryLabel.toUpperCase()}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">ISSUED:</span>
                        <span className="font-bold text-primary">
                            {formatDayDate(news.created_at).toUpperCase()}
                        </span>
                    </div>
                </div>
            </div>

            {/* CTA */}
            <div className="p-4 pt-3">
                <Link
                    href={href}
                    className="block w-full text-center py-2 bg-foreground hover:bg-primary text-background font-[family-name:var(--font-teletype)] text-xs uppercase font-bold tracking-widest transition-colors"
                >
                    READ DISPATCH
                </Link>
            </div>
        </article>
    );
}
