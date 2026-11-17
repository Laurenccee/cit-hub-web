'use client';

import type { ReactNode } from 'react';
import {
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

export interface EditRecordAside {
    /** Small caps label at the top of the side pane, e.g. "Proof sheet". */
    label: string;
    /** Optional stamp shown opposite the label, e.g. "Live". */
    badge?: string;
    description?: string;
    /** The live preview itself (card, plate, summary…). */
    children: ReactNode;
    /** Footnote pinned to the bottom of the pane. */
    footer?: ReactNode;
}

export interface EditRecordShellProps {
    /** Small crimson kicker above the title. */
    eyebrow: string;
    title: string;
    description: ReactNode;
    /** Photo + name + meta plate rendered at the top of the form body. */
    identity?: ReactNode;
    /** Optional side pane. Hidden below `lg` so the form gets the full width. */
    aside?: EditRecordAside;
    /** Footer content, usually a `RecordActionBar`. */
    footer?: ReactNode;
    children: ReactNode;
}

/**
 * Shared frame for the student and personnel edit records. Owns the dialog
 * header, the scrollable body, the optional proof-sheet pane, and the pinned
 * action bar so both edit surfaces stay pixel-identical.
 */
export function EditRecordShell({
    eyebrow,
    title,
    description,
    identity,
    aside,
    footer,
    children,
}: EditRecordShellProps) {
    return (
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
            {aside ? (
                <aside className="hidden w-72 shrink-0 flex-col gap-3 overflow-y-auto border-b-2 border-foreground bg-secondary/30 p-4 lg:flex lg:border-r-2 lg:border-b-0">
                    <div className="flex items-center justify-between border-b border-dashed border-foreground/30 pb-1.5">
                        <p className="font-teletype text-micro font-bold uppercase tracking-wider text-foreground">
                            {aside.label}
                        </p>
                        {aside.badge ? (
                            <span className="border border-foreground px-1 font-teletype text-[9px] font-bold uppercase tracking-wider text-destructive">
                                {aside.badge}
                            </span>
                        ) : null}
                    </div>
                    {aside.description ? (
                        <p className="font-press-serif text-xs italic leading-relaxed text-muted-foreground">
                            {aside.description}
                        </p>
                    ) : null}
                    {aside.children}
                    {aside.footer ? (
                        <p className="mt-auto border-t border-dashed border-foreground/30 pt-2 font-teletype text-[9px] uppercase leading-relaxed tracking-wider text-muted-foreground">
                            {aside.footer}
                        </p>
                    ) : null}
                </aside>
            ) : null}

            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                <DialogHeader className="shrink-0 gap-1 px-4 pt-4 pb-3 pr-12">
                    <p className="font-teletype text-[10px] font-bold uppercase tracking-label-wider text-primary">
                        {eyebrow}
                    </p>
                    <DialogTitle className="font-grotesque text-lg font-bold uppercase leading-none tracking-wide text-foreground">
                        {title}
                    </DialogTitle>
                    <DialogDescription className="font-press-serif text-xs italic leading-relaxed text-muted-foreground">
                        {description}
                    </DialogDescription>
                </DialogHeader>

                <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
                    {identity}
                    {children}
                </div>

                {footer ? (
                    <DialogFooter className="shrink-0 px-4 py-3 sm:justify-between">
                        {footer}
                    </DialogFooter>
                ) : null}
            </div>
        </div>
    );
}
