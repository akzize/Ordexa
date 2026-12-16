'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import { fieldStyles, inlineFieldStyles } from './field-styles';

const Textarea = React.forwardRef<HTMLTextAreaElement, React.ComponentProps<'textarea'> & { variant?: 'default' | 'inline' }>(
  ({ className, variant = 'default', ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={cn(
          variant === 'inline' ? inlineFieldStyles : cn(fieldStyles, 'w-full py-2'),
          className
        )}
        {...props}
      />
    );
  }
);
Textarea.displayName = 'Textarea';

export { Textarea };
