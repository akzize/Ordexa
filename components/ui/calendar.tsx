'use client';

import { DayPicker } from 'react-day-picker';
import { buttonVariants } from './button';
import { cn } from '@/lib/utils';

export function Calendar(props: React.ComponentProps<typeof DayPicker>) {
  return (
    <DayPicker
      showOutsideDays
      classNames={{
        root: 'relative p-3',
        month_caption: 'flex h-9 items-center justify-center px-9 text-label-md font-label',
        nav: 'absolute inset-x-3 top-3 flex justify-between',
        button_previous: buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
        button_next: buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
        chevron: 'size-4 fill-current',
        month_grid: 'w-full border-collapse',
        weekday: 'size-8 text-center text-label-sm font-normal text-muted-foreground',
        day: 'p-0 text-center',
        day_button: cn(
          buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
          'size-8 p-0 font-normal',
        ),
        today: '[&>button]:ring-1 [&>button]:ring-inset [&>button]:ring-ring',
        selected: '[&>button]:bg-primary [&>button]:text-primary-foreground [&>button:hover]:bg-primary',
        outside: 'text-muted-foreground',
        disabled: 'opacity-50',
      }}
      {...props}
    />
  );
}
