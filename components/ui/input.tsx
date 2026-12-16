'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import { fieldStyles, inlineFieldStyles } from './field-styles';

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'> & { variant?: 'default' | 'inline' }>(
  ({ className, variant = 'default', type = 'text', ...props }, ref) => {
    return (
      <input
        ref={ref}
        type={type}
        className={cn(
          variant === 'inline' ? inlineFieldStyles : cn(fieldStyles, 'h-control w-full'),
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';

export { Input };
