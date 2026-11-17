import type { ReactNode } from 'react';

interface RecordSectionProps {
    /** Two-digit folio number, e.g. "01". */
    index: string;
    title: string;
    /** Optional press-serif hint under the section band. */
    description?: string;
    children: ReactNode;
}

/** Numbered, bordered field group shared by the student and personnel records. */
export function RecordSection({ index, title, description, children }: RecordSectionProps) {
    return (
        <section className="border-2 border-foreground">
            <div className="flex items-center gap-2 border-b-2 border-foreground bg-secondary/60 px-2.5 py-1">
                <span className="bg-foreground px-1.5 py-0.5 font-teletype text-micro font-bold leading-none text-background">
                    {index}
                </span>
                <h3 className="font-grotesque text-xs font-bold uppercase tracking-wide text-foreground">
                    {title}
                </h3>
            </div>
            <div className="flex flex-col gap-3 p-3">
                {description ? (
                    <p className="border-b border-dashed border-foreground/30 pb-2 font-press-serif text-xs italic leading-relaxed text-muted-foreground">
                        {description}
                    </p>
                ) : null}
                {children}
            </div>
        </section>
    );
}
