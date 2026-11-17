import * as React from 'react';

import { cn } from '@/lib/utils';

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
    return (
        <textarea
            data-slot="textarea"
            className={cn(
                'flex field-sizing-content min-h-16 w-full resize-none rounded-none border-2 border-foreground bg-card px-2.5 py-2 font-teletype text-sm transition-colors outline-none placeholder:font-press-serif placeholder:text-xs placeholder:italic placeholder:tracking-normal placeholder:text-muted-foreground/80 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25 disabled:cursor-not-allowed disabled:bg-secondary disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 md:text-xs',
                className,
            )}
            {...props}
        />
    );
}

export { Textarea };
