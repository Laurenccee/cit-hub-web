import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface CardEmptyStateProps {
    icon?: ReactNode;
    title: string;
    description: string;
    /** Optional recovery control, e.g. a "clear filters" link button. */
    action?: ReactNode;
    className?: string;
}

export function CardEmptyState({ icon, title, description, action, className }: CardEmptyStateProps) {
    return (
        <div
            className={cn(
                'flex flex-col items-center justify-center gap-3 border-2 border-dashed border-foreground/40 bg-background px-4 py-8 text-center',
                className,
            )}
        >
            {icon ? (
                <div className="flex size-10 items-center justify-center border-2 border-foreground bg-secondary text-muted-foreground">
                    {icon}
                </div>
            ) : null}
            <div className="space-y-1">
                <p className="font-teletype text-2xs font-bold uppercase tracking-widest text-primary">{title}</p>
                <p className="font-press-serif text-xs italic leading-relaxed text-muted-foreground">{description}</p>
            </div>
            {action}
        </div>
    );
}
