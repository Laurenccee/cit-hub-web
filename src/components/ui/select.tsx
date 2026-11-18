import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

const selectVariants = cva(
    'w-full min-w-0 rounded-none border-2 border-foreground bg-card font-teletype text-xs text-foreground outline-none transition-colors focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25 disabled:cursor-not-allowed disabled:bg-secondary disabled:opacity-60',
    {
        variants: {
            size: {
                sm: 'h-8 px-2 text-[11px]',
                default: 'h-9 px-3 text-xs',
                lg: 'h-10 px-3 text-xs',
            },
        },
        defaultVariants: {
            size: 'default',
        },
    },
);

function Select({
    className,
    size,
    ...props
}: Omit<React.ComponentProps<'select'>, 'size'> & VariantProps<typeof selectVariants>) {
    return <select data-slot="select" className={cn(selectVariants({ size, className }))} {...props} />;
}

export { Select };
