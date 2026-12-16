import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { cn } from '@/lib/utils';
import { emitRouteTransitionStart, ROUTE_START_EVENT } from '@/lib/useTransitionRouter';

describe('cn utility', () => {
  it('allows compact controls to override the shared height', () => {
    expect(cn('h-control', 'h-7')).toBe('h-7');
    expect(cn('size-control', 'size-8')).toBe('size-8');
  });

  it('merges conditional classes and resolves conflicting Tailwind utilities', () => {
    expect(cn('px-2 py-1', false && 'hidden', 'px-4')).toBe('py-1 px-4');
    expect(cn('text-sm', undefined, null, 'font-semibold')).toBe('text-sm font-semibold');
  });

  it('treats every typography token in globals.css as a size, not a color', () => {
    const css = readFileSync('app/globals.css', 'utf8');
    const sizes = [...css.matchAll(/^\.(text-[a-z-]+) \{/gm)].map((m) => m[1]);
    expect(sizes.length).toBeGreaterThan(0);

    for (const size of sizes) {
      expect(cn(size, 'text-light-on-primary')).toBe(`${size} text-light-on-primary`);
      expect(cn('text-light-on-primary', size)).toBe(`text-light-on-primary ${size}`);
    }
    expect(cn('text-label-md', 'text-label-sm')).toBe('text-label-sm');
  });
});

describe('route transition events', () => {
  it('dispatches ordexa:route-start event with target href detail', () => {
    const listener = vi.fn();
    window.addEventListener(ROUTE_START_EVENT, listener);

    emitRouteTransitionStart('/tasks');

    expect(listener).toHaveBeenCalledTimes(1);
    const event = listener.mock.calls[0][0] as CustomEvent<{ href?: string }>;
    expect(event.detail.href).toBe('/tasks');

    window.removeEventListener(ROUTE_START_EVENT, listener);
  });
});
