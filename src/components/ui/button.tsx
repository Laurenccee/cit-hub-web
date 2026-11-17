import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';

import { cn } from '@/lib/utils';

const buttonVariants = cva(
    "group/button inline-flex shrink-0 items-center justify-center gap-1.5 rounded-none border-2 font-teletype text-[11px] font-bold tracking-widest whitespace-nowrap uppercase transition-[background-color,color,box-shadow,transform] outline-none select-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-40 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    {
        variants: {
            variant: {
                default:
                    'border-foreground bg-primary text-primary-foreground press-shadow-sm hover:bg-primary/90 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
                outline:
                    'border-foreground bg-card text-foreground press-shadow-sm hover:bg-foreground hover:text-background active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
                secondary:
                    'border-foreground bg-secondary text-secondary-foreground press-shadow-sm hover:bg-foreground hover:text-background active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
                ghost: 'border-transparent bg-transparent text-foreground hover:bg-secondary hover:text-foreground',
                destructive:
                    'border-foreground bg-destructive text-white press-shadow-sm hover:bg-destructive/90 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
                link: 'border-transparent px-0 text-primary underline underline-offset-4 hover:underline hover:text-primary/80',
            },
            size: {
                default:
                    "h-8 gap-1.5 px-3 text-[11px] has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3.5",
                link: "h-8 gap-1 px-0 text-[11px] [&_svg:not([class*='size-'])]:size-3.5",
                xs: "h-5 gap-1 px-2 text-[0.625rem] [&_svg:not([class*='size-'])]:size-2.5",
                sm: "h-6 gap-1 px-2.5 text-[10px] [&_svg:not([class*='size-'])]:size-3",
                lg: "h-9 gap-1.5 px-4 text-[11px] [&_svg:not([class*='size-'])]:size-4",
                xl: "h-10 gap-2 px-5 text-xs [&_svg:not([class*='size-'])]:size-4",
                icon: "size-8 [&_svg:not([class*='size-'])]:size-3.5",
                'icon-xs': "size-5 [&_svg:not([class*='size-'])]:size-2.5",
                'icon-sm': "size-6 [&_svg:not([class*='size-'])]:size-3",
                'icon-lg': "size-8 [&_svg:not([class*='size-'])]:size-4",
                'icon-xl': "size-10 [&_svg:not([class*='size-'])]:size-5",
            },
        },
        defaultVariants: {
            variant: 'default',
            size: 'default',
        },
    },
);

function Button({
    className,
    variant = 'default',
    size = 'default',
    asChild = false,
    ...props
}: React.ComponentProps<'button'> &
    VariantProps<typeof buttonVariants> & {
        asChild?: boolean;
    }) {
    const Comp = asChild ? Slot.Root : 'button';

    return (
        <Comp
            data-slot="button"
            data-variant={variant}
            data-size={size}
            className={cn(buttonVariants({ variant, size, className }))}
            {...props}
        />
    );
}

export { Button, buttonVariants };
