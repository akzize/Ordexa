'use client';

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useOrdexa } from '@/context/OrdexaContext';
import { Input } from '@/components/ui/input';
import { StyledSelect } from '@/components/ui/select';
import { useT } from '@/lib/i18n';

const timeOptions = (count: number) => Array.from({ length: count }, (_, index) => {
  const time = String(index).padStart(2, '0');
  return { value: time, label: time };
});

const minutes = timeOptions(60);

export default function CalendarPage() {
  const t = useT();
  const { calendarEvents, addCalendarEvent } = useOrdexa();
  const [monthOffset, setMonthOffset] = useState(0);
  const [selectedDay, setSelectedDay] = useState(1);
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('10:00');
  const [hour = 'none', minute = '00'] = newTime ? newTime.split(':') : [];

  const calDate = new Date(2026, 11 + monthOffset, 1);
  const year = calDate.getFullYear();
  const month = calDate.getMonth();
  const monthLabel = t.date(calDate, { month: 'long', year: 'numeric' });
  // January 1st, 2024 was a Monday.
  const weekdays = [1, 2, 3, 4, 5, 6, 7].map((day) => t.date(new Date(2024, 0, day), { weekday: 'short' }));
  const hours = [{ value: 'none', label: t('No time') }, ...timeOptions(24)];

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
  const days: { day: number | null }[] = [];
  for (let i = 0; i < firstWeekday; i++) days.push({ day: null });
  for (let d = 1; d <= daysInMonth; d++) days.push({ day: d });

  const selectedDayEvents = calendarEvents.filter(
    (e) => e.day === selectedDay && e.month === month && e.year === year
  );

  return (
    <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 lg:px-6 py-5 pb-24 lg:pb-8 flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            {t('Calendar')}
          </h1>
          <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
            {t('Milestones, reviews, and standup schedule for {month}.', { month: monthLabel })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMonthOffset((m) => m - 1)}
            aria-label={t('Previous month')}
            className="p-2 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border hover:border-lavender"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="font-title text-title-md min-w-[140px] text-center inline-block first-letter:uppercase">
            {monthLabel}
          </span>
          <button
            type="button"
            onClick={() => setMonthOffset((m) => m + 1)}
            aria-label={t('Next month')}
            className="p-2 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border hover:border-lavender"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-8 bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-5">
          <div className="grid grid-cols-7 gap-2 text-center mb-2">
            {weekdays.map((d) => (
              <span key={d} className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted py-1">
                {d}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {days.map((cell, idx) => {
              if (!cell.day) return <div key={`empty-${idx}`} className="h-20" />;
              const dayEvs = calendarEvents.filter(
                (e) => e.day === cell.day && e.month === month && e.year === year
              );
              const isSelected = cell.day === selectedDay;
              return (
                <button
                  key={cell.day}
                  type="button"
                  onClick={() => setSelectedDay(cell.day!)}
                  className={`h-20 p-2 rounded-xl border text-left flex flex-col justify-between transition-colors ${
                    isSelected
                      ? 'border-light-primary dark:border-dark-primary bg-primary-container/30'
                      : 'border-light-border dark:border-dark-border hover:bg-light-surface-container/50 dark:hover:bg-dark-surface-container/50'
                  }`}
                >
                  <span className="font-mono text-mono-sm tabular-nums">{cell.day}</span>
                  <div className="flex flex-col gap-0.5 overflow-hidden">
                    {dayEvs.slice(0, 2).map((ev) => (
                      <span
                        key={ev.id}
                        className="truncate font-label text-[10px] px-1.5 py-0.5 rounded bg-primary-container text-on-primary-container"
                      >
                        {ev.title}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-4 bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-5 flex flex-col gap-4">
          <h2 className="font-title text-title-lg">
            {t.date(new Date(year, month, selectedDay), { month: 'long', day: 'numeric', year: 'numeric' })}
          </h2>
          <div className="flex flex-col gap-2">
            {selectedDayEvents.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                {t('No events scheduled for this day.')}
              </p>
            ) : (
              selectedDayEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="p-3 rounded-xl bg-light-surface-container dark:bg-dark-surface-container flex items-center justify-between gap-2"
                >
                  <span className="font-label text-label-md truncate">{ev.title}</span>
                  <span className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
                    {ev.time}
                  </span>
                </div>
              ))
            )}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newTitle.trim()) return;
              addCalendarEvent(selectedDay, month, year, newTitle, newTime);
              setNewTitle('');
            }}
            className="flex flex-col gap-2 pt-3 border-t border-light-border dark:border-dark-border"
          >
            <Input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder={t('Add event title...')}
              className="text-body-sm"
            />
            <div className="flex flex-wrap items-center gap-2">
              <StyledSelect
                ariaLabel={t('Event hour')}
                options={hours}
                value={hour}
                onValueChange={(nextHour) => setNewTime(nextHour === 'none' ? '' : `${nextHour}:${minute}`)}
                className="w-28 tabular-nums"
              />
              <StyledSelect
                ariaLabel={t('Event minute')}
                options={minutes}
                value={minute}
                onValueChange={(nextMinute) => setNewTime(`${hour}:${nextMinute}`)}
                disabled={hour === 'none'}
                className="w-18 tabular-nums"
              />
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-1.5 whitespace-nowrap px-3 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
              >
                <Plus className="w-4 h-4" />
                <span>{t('Add event')}</span>
              </button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}
