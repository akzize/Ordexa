import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-label text-label-sm transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-primary-container text-on-primary-container',
        secondary:
          'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-muted dark:text-dark-on-surface-muted',
        mint: 'bg-mint-container text-on-mint-container',
        amber: 'bg-amber-container text-on-amber-container',
        coral: 'bg-coral-container text-on-coral-container',
        sky: 'bg-sky-container text-on-sky-container',
        outline:
          'border border-light-border dark:border-dark-border text-light-on-surface-muted dark:text-dark-on-surface-muted',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
