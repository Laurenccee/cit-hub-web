import * as React from 'react';

import { cn } from '@/lib/utils';

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
    return (
        <input
            type={type}
            data-slot="input"
            className={cn(
                'h-8 w-full min-w-0 rounded-none border-2 border-foreground bg-card px-2.5 py-1 font-teletype text-sm transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:font-teletype file:text-xs file:font-bold file:uppercase file:tracking-widest file:text-foreground placeholder:font-press-serif placeholder:text-xs placeholder:italic placeholder:tracking-normal placeholder:text-muted-foreground/80 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-secondary disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 md:text-xs',
                className,
            )}
            {...props}
        />
    );
}

export { Input };
