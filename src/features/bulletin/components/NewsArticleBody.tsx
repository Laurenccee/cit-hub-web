import { Newspaper } from 'lucide-react';
import { CardEmptyState } from '@/components/shared/CardEmptyState';
import type { NewsItem } from '../types';

/**
 * A short, punctuation-free line between paragraphs reads as a desk subhead
 * ("Ang Insidente") rather than running copy.
 */
function isSubheading(line: string) {
    return (
        line.length <= 48 &&
        /^[A-Za-zÀ-ÿ0-9 ]+$/.test(line) &&
        !/[.:!?,]$/.test(line) &&
        line.split(' ').length <= 6
    );
}

/** The running copy: lede, body paragraphs, and the closing dispatch rule. */
export function NewsArticleBody({ article }: { article: NewsItem }) {
    const lede = article.description?.trim() ?? '';
    const reference = article.id.slice(0, 8).toUpperCase();
    const paragraphs = (article.content ?? '')
        .split(/\n+/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0 && line !== lede);

    return (
        <article className="border-2 border-foreground bg-card press-shadow">
            <div className="flex items-center justify-between gap-2 border-b-2 border-foreground bg-foreground px-3 py-1.5 font-teletype text-[11px] uppercase tracking-widest text-background">
                <span className="font-bold text-background/80">Full dispatch</span>
                <span className="text-background/60">Ref #{reference}</span>
            </div>

            <div className="mx-auto flex w-full max-w-[68ch] flex-col gap-4 p-4 sm:p-6">
                {lede ? (
                    <p className="press-drop-cap border-b border-dashed border-foreground/30 pb-4 font-press-serif text-base leading-relaxed text-foreground">
                        {lede}
                    </p>
                ) : null}

                {paragraphs.length > 0 ? (
                    <div className="flex flex-col gap-3">
                        {paragraphs.map((line, index) =>
                            isSubheading(line) ? (
                                <h2
                                    key={index}
                                    className="mt-1 font-grotesque text-sm font-bold uppercase tracking-wide text-primary"
                                >
                                    {line}
                                </h2>
                            ) : (
                                <p
                                    key={index}
                                    className="font-press-serif text-[15px] leading-relaxed text-foreground"
                                >
                                    {line}
                                </p>
                            ),
                        )}
                    </div>
                ) : null}

                {!lede && paragraphs.length === 0 ? (
                    <CardEmptyState
                        icon={<Newspaper className="h-6 w-6" />}
                        title="No dispatch copy on file"
                        description="The full text of this bulletin entry has not been published yet."
                    />
                ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-foreground bg-secondary/60 px-3 py-1.5 font-teletype text-[10px] font-bold uppercase tracking-label-wider text-muted-foreground">
                <span>— End of dispatch —</span>
                <span>CIT Chronicle • Campus press bureau</span>
            </div>
        </article>
    );
}
