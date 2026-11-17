import { ReactNode } from 'react';

interface CardEmptyStateProps {
    icon: ReactNode;
    title: string;
    description: string;
}

export function CardEmptyState({ icon, title, description }: CardEmptyStateProps) {
    return (
        <div className="flex flex-col items-center justify-center gap-3 border-2 border-dashed border-foreground/40 bg-background px-4 py-8 text-center">
            <div className="flex size-10 items-center justify-center border-2 border-foreground bg-secondary text-muted-foreground">
                {icon}
            </div>
            <div className="space-y-1">
                <p className="font-teletype text-[10px] font-bold uppercase tracking-widest text-primary">{title}</p>
                <p className="font-press-serif text-xs italic leading-relaxed text-muted-foreground">{description}</p>
            </div>
        </div>
    );
}
