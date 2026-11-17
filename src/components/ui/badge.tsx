import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';

import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'group/badge inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-none border whitespace-nowrap uppercase transition-colors font-teletype font-bold tracking-widest focus-visible:ring-2 focus-visible:ring-ring/40 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 aria-invalid:border-destructive [&>svg]:pointer-events-none [&>svg]:size-2.5!',
  {
    variants: {
      variant: {
        default: 'border-foreground bg-primary text-primary-foreground [a]:hover:bg-primary/90',
        secondary: 'border-foreground bg-secondary text-secondary-foreground [a]:hover:bg-secondary/80',
        destructive: 'border-destructive bg-destructive text-white [a]:hover:bg-destructive/90',
        outline: 'border-foreground bg-card text-foreground [a]:hover:bg-foreground [a]:hover:text-background',
        ghost: 'border-transparent bg-transparent text-muted-foreground hover:bg-secondary',
        link: 'border-transparent bg-transparent text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-5 px-1.5 text-[10px]',
        sm: 'h-4 px-1 text-[9px]',
        lg: 'h-6 px-2 text-[11px]',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

function Badge({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  ...props
}: React.ComponentProps<'span'> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'span';

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      data-size={size}
      className={cn(badgeVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
