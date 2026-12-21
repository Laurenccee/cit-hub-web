import { cn } from '@/lib/utils';

const TONES = {
    /** On pulp/card backgrounds. */
    primary: 'bg-primary',
    /** On crimson or ink bands. */
    inverse: 'bg-primary-foreground',
} as const;

const SIZES = {
    sm: 'size-1.5',
    md: 'size-2',
} as const;

interface LiveDotProps {
    tone?: keyof typeof TONES;
    size?: keyof typeof SIZES;
    className?: string;
}

/** Pulsing "on air" indicator shared by the live wires and gate terminals. */
export function LiveDot({ tone = 'primary', size = 'md', className }: LiveDotProps) {
    return (
        <span aria-hidden="true" className={cn('relative flex shrink-0', SIZES[size], className)}>
            <span
                className={cn(
                    'absolute inline-flex size-full animate-ping rounded-full opacity-75',
                    TONES[tone],
                )}
            />
            <span className={cn('relative inline-flex size-full rounded-full', TONES[tone])} />
        </span>
    );
}
