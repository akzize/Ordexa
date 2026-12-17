'use client';

import { useId, useRef, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { useT } from '@/lib/i18n';
import { toDateString } from '@/lib/tasks';
import { cn } from '@/lib/utils';
import { Button } from './button';
import { Calendar } from './calendar';
import { fieldStyles } from './field-styles';
import { Popover, PopoverContent, PopoverTrigger } from './popover';

interface DatePickerProps {
  id?: string;
  name?: string;
  value: string | null;
  onValueChange: (value: string | null) => void;
  className?: string;
  'aria-label'?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
}

export function DatePicker({
  name, value, onValueChange, className, 'aria-describedby': description, ...props
}: DatePickerProps) {
  const t = useT();
  const valueId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const date = value ? new Date(`${value}T12:00:00`) : undefined;
  const selected = date && !Number.isNaN(date.getTime()) ? date : undefined;

  function selectDate(day?: Date) {
    onValueChange(day ? toDateString(day) : null);
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      {name && <input type="hidden" name={name} value={value ?? ''} />}
      <PopoverTrigger asChild>
        <button
          type="button"
          ref={trigger}
          aria-describedby={description ? `${valueId} ${description}` : valueId}
          className={cn(fieldStyles, 'h-control w-full justify-between gap-2 text-left', className)}
          {...props}
        >
          <span id={valueId} className={cn('truncate', !selected && 'text-muted-foreground')}>
            {selected ? t.date(selected, { dateStyle: 'medium' }) : t('Pick a date')}
          </span>
          <CalendarDays aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        ref={content}
        align="start"
        aria-label={t('Choose a date')}
        className="max-h-[var(--radix-popover-content-available-height)] overflow-y-auto"
        onOpenAutoFocus={(event) => {
          const day = content.current?.querySelector<HTMLButtonElement>('[data-day] button[tabindex="0"]');
          if (!day) return;
          event.preventDefault();
          day.focus();
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (document.activeElement === document.body) trigger.current?.focus();
        }}
      >
        <Calendar mode="single" required selected={selected} defaultMonth={selected} onSelect={selectDate} />
        {selected && (
          <div className="border-t border-border px-3 py-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => selectDate()}>
              {t('Clear date')}
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
