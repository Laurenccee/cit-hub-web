import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

const TONES = {
    dark: {
        band: 'bg-foreground text-background',
        subtitle: 'text-background/70',
    },
    crimson: {
        band: 'bg-primary text-primary-foreground',
        subtitle: 'text-primary-foreground/80',
    },
} as const;

type PanelTone = keyof typeof TONES;

interface PanelHeaderProps {
    title: ReactNode;
    subtitle?: ReactNode;
    /** `dark` for newsroom bands, `crimson` for the live/urgent band. */
    tone?: PanelTone;
    /** Right-aligned chip, count, or control. */
    actions?: ReactNode;
    className?: string;
}

/**
 * The band that sits flush at the top of a press panel. Pair it with
 * `<Card className="gap-0 py-0">` so the band touches the 2px frame.
 */
export function PanelHeader({ title, subtitle, tone = 'dark', actions, className }: PanelHeaderProps) {
    const { band, subtitle: subtitleTone } = TONES[tone];

    return (
        <div
            className={cn(
                'flex items-center justify-between gap-2 border-b-2 border-foreground px-3 py-2',
                band,
                className,
            )}
        >
            <div className="min-w-0">
                <h2 className="font-grotesque text-lg font-bold uppercase leading-none tracking-wide">{title}</h2>
                {subtitle ? (
                    <p className={cn('mt-1 font-teletype text-[9px] uppercase tracking-wider', subtitleTone)}>
                        {subtitle}
                    </p>
                ) : null}
            </div>
            {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
        </div>
    );
}
