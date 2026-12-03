'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(
  ({ className, type = 'text', ...props }, ref) => {
    return (
      <input
        ref={ref}
        type={type}
        className={cn(
          'appearance-none flex h-9 w-full rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background px-3 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface shadow-xs transition-colors placeholder:text-light-on-surface-muted/70 dark:placeholder:text-dark-on-surface-muted/70 hover:border-lavender/70 focus:outline-none focus:ring-2 focus:ring-lavender/35 focus:border-lavender disabled:cursor-not-allowed disabled:opacity-50 [color-scheme:light] dark:[color-scheme:dark]',
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';

export { Input };
