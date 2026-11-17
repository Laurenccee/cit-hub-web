import type { ReactNode } from 'react';

interface RecordIdentityPlateProps {
    /** Square photo dropzone (or read-only portrait). */
    photo: ReactNode;
    name: string;
    /** Teletype line under the name, e.g. "214290 • 1ST YEAR • SECTION A". */
    meta?: string;
    /** Italic serif note under the dashed rule, e.g. course — major. */
    note?: string;
}

/** The identity plate shared by the student and personnel edit records. */
export function RecordIdentityPlate({ photo, name, meta, note }: RecordIdentityPlateProps) {
    return (
        <div className="flex items-center gap-3 border-2 border-foreground bg-secondary/50 p-3">
            <div className="h-20 w-20 shrink-0">{photo}</div>
            <div className="min-w-0">
                <p className="truncate font-grotesque text-lg font-bold uppercase leading-none tracking-tight text-foreground">
                    {name}
                </p>
                {meta ? (
                    <p className="mt-1 truncate font-teletype text-micro font-bold uppercase tracking-label-wider text-muted-foreground">
                        {meta}
                    </p>
                ) : null}
                {note ? (
                    <p className="mt-1.5 border-t border-dashed border-foreground/30 pt-1.5 font-press-serif text-xs italic leading-relaxed text-muted-foreground">
                        {note}
                    </p>
                ) : null}
            </div>
        </div>
    );
}
