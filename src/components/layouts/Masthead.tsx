import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { PageContainer } from './PageLayout';

/** Copy that is identical on every public masthead. */
const CIT_PRESS = {
    name: 'CIT HUB',
    institution: 'AKLAN STATE UNIVERSITY — COLLEGE OF INDUSTRIAL TECHNOLOGY',
    bulletin: 'BULLETIN',
    tagline: 'FORGING INNOVATION & TECHNOLOGY',
    desk: 'CAMPUS EVENTS, TECHNICAL EXPOS & ACADEMIC ARTICLES',
} as const;

interface MastheadRowProps {
    left: ReactNode;
    center: ReactNode;
    right: ReactNode;
    className?: string;
}

/**
 * One three-track row: genuinely left / center / right on wide screens.
 * Below `sm` the row collapses to two tracks and the center cell steps aside.
 */
function MastheadRow({ left, center, right, className }: MastheadRowProps) {
    return (
        <div
            className={cn(
                'grid grid-cols-2 items-center gap-x-4 font-teletype uppercase sm:grid-cols-[1fr_minmax(0,auto)_1fr]',
                className,
            )}
        >
            <div className="min-w-0 text-left sm:truncate">{left}</div>
            <div className="hidden min-w-0 truncate text-center font-bold text-primary font-grotesque sm:block">{center}</div>
            <div className="min-w-0 text-right sm:truncate">{right}</div>
        </div>
    );
}

interface MastheadProps {
    /** The paper name, e.g. "The CIT TIMELINE". */
    title: string;
    tagline?: ReactNode;
    topLeft?: ReactNode;
    topCenter?: ReactNode;
    topRight?: ReactNode;
    left?: ReactNode;
    center?: ReactNode;
    right?: ReactNode;
    className?: string;
}

/**
 * The shared public masthead: press rule on top, oversized nameplate, dateline
 * row underneath. Every public page should render this instead of its own copy.
 */
export function Masthead({
    title,
    tagline = CIT_PRESS.tagline,
    topLeft = CIT_PRESS.name,
    topCenter = CIT_PRESS.institution,
    topRight = CIT_PRESS.bulletin,
    left,
    center = CIT_PRESS.desk,
    right,
    className,
}: MastheadProps) {
    return (
        <header className={className}>
          <PageContainer className="pb-2 pt-5">
            <MastheadRow
                left={topLeft}
                center={topCenter}
                right={topRight}
                className="mb-2 border-b border-foreground pb-1 text-[11px] tracking-widest text-muted-foreground"
            />

            <div className="border-b-4 border-foreground py-2 text-center">
                <div className="mb-1 flex items-center justify-center gap-3">
                    <span className="hidden h-0.5 w-16 bg-foreground sm:block" />
                    <span className="font-teletype text-xs font-bold uppercase tracking-[0.3em] text-primary">
                        {tagline}
                    </span>
                    <span className="hidden h-0.5 w-16 bg-foreground sm:block" />
                </div>

                <h1 className="my-0 font-grotesque text-6xl font-bold uppercase leading-none tracking-tight text-foreground sm:text-7xl md:text-8xl lg:text-9xl">
                    {title}
                </h1>

                <MastheadRow
                    left={left}
                    center={center}
                    right={right}
                    className="mt-2 border-t border-foreground pt-1 text-xs text-muted-foreground"
                />
            </div>
          </PageContainer>
        </header>
    );
}
