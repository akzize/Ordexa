import { describe, expect, it, vi } from 'vitest';
import { cn } from '@/lib/utils';
import { emitRouteTransitionStart, ROUTE_START_EVENT } from '@/lib/useTransitionRouter';
import {
  INITIAL_DOCS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PROJECTS,
  INITIAL_TASKS,
  INITIAL_WORKSPACES,
  TEAM_MEMBERS,
} from '@/lib/seed-data';

describe('cn utility', () => {
  it('merges conditional classes and resolves conflicting Tailwind utilities', () => {
    expect(cn('px-2 py-1', false && 'hidden', 'px-4')).toBe('py-1 px-4');
    expect(cn('text-sm', undefined, null, 'font-semibold')).toBe('text-sm font-semibold');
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

describe('seed data integrity', () => {
  it('contains valid workspaces, projects, tasks, docs, and notifications', () => {
    expect(INITIAL_WORKSPACES.length).toBeGreaterThanOrEqual(3);
    expect(INITIAL_PROJECTS.length).toBeGreaterThanOrEqual(3);
    expect(INITIAL_TASKS.length).toBeGreaterThanOrEqual(5);
    expect(INITIAL_DOCS.length).toBeGreaterThanOrEqual(2);
    expect(INITIAL_NOTIFICATIONS.length).toBeGreaterThanOrEqual(2);
  });

  it('does not contain expired lh3.googleusercontent.com avatar URLs', () => {
    for (const member of Object.values(TEAM_MEMBERS)) {
      expect(member.avatarUrl).not.toContain('lh3.googleusercontent.com');
    }
  });
});
