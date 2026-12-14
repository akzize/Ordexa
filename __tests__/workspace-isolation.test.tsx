import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { NotionBlockEditor } from '@/components/NotionBlockEditor';
import { OrdexaProvider, useOrdexa } from '@/context/OrdexaContext';
import { INITIAL_ACTIVITY, INITIAL_NOTIFICATIONS } from '@/lib/seed-data';

type Ctx = ReturnType<typeof useOrdexa>;

async function renderContext() {
  const ref: { current: Ctx | null } = { current: null };
  function Probe() {
    const value = useOrdexa();
    React.useEffect(() => {
      ref.current = value;
    });
    return null;
  }
  render(
    <OrdexaProvider>
      <Probe />
    </OrdexaProvider>
  );
  await act(async () => {
    await Promise.resolve();
  });
  return () => ref.current!;
}

describe('workspace isolation', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('shows no data from other workspaces in a new workspace', async () => {
    const ctx = await renderContext();
    act(() => {
      ctx().createWorkspace('Fresh', 'Personal');
    });

    expect(ctx().workspaceTasks).toEqual([]);
    expect(ctx().timeEntries).toEqual([]);
    expect(ctx().calendarEvents).toEqual([]);
    expect(ctx().notifications).toEqual([]);
    expect(ctx().unreadCount).toBe(0);
    expect(ctx().activities).toEqual([]);
    // The starter project and doc belong to the new workspace
    expect(ctx().workspaceProjects.map((p) => p.name)).toEqual(['Fresh Core']);
    expect(ctx().workspaceDocs).toHaveLength(1);
  });

  it('has no active doc when the workspace has no docs', async () => {
    const ctx = await renderContext();
    act(() => ctx().switchWorkspace('ws-northstar'));

    expect(ctx().workspaceDocs).toEqual([]);
    expect(ctx().activeDoc).toBeNull();
  });

  it('keeps items created in one workspace out of the others', async () => {
    const ctx = await renderContext();
    const acmeEvents = ctx().calendarEvents.length;
    act(() => ctx().switchWorkspace('ws-northstar'));
    act(() => ctx().addCalendarEvent(5, 11, 2026, 'Client call', '09:00'));
    act(() => ctx().logTimerSession());
    act(() => ctx().createProject({ name: 'Invoices', category: 'Freelance', description: '' }));

    expect(ctx().calendarEvents.map((e) => e.title)).toEqual(['Client call']);
    expect(ctx().timeEntries).toHaveLength(1);
    expect(ctx().activities.map((a) => a.highlight)).toEqual(['Invoices']);

    act(() => ctx().switchWorkspace('ws-acme'));
    expect(ctx().calendarEvents).toHaveLength(acmeEvents);
    expect(ctx().activities.map((a) => a.highlight)).not.toContain('Invoices');
  });

  it('marks notifications read only in the active workspace', async () => {
    const ctx = await renderContext();
    const unread = ctx().unreadCount;
    expect(unread).toBeGreaterThan(0);

    act(() => ctx().switchWorkspace('ws-northstar'));
    act(() => ctx().markAllNotificationsRead());
    act(() => ctx().switchWorkspace('ws-acme'));
    expect(ctx().unreadCount).toBe(unread);

    act(() => ctx().markAllNotificationsRead());
    expect(ctx().unreadCount).toBe(0);
  });

  it('keeps notifications and activity saved before they had a workspace', async () => {
    const strip = (items: object[]) => items.map((i) => ({ ...i, workspaceId: undefined }));
    window.localStorage.setItem(
      'ordexa-app-state-v1',
      JSON.stringify({
        notifications: strip(INITIAL_NOTIFICATIONS),
        activities: strip(INITIAL_ACTIVITY),
      })
    );
    const ctx = await renderContext();

    expect(ctx().notifications).toHaveLength(INITIAL_NOTIFICATIONS.length);
    expect(ctx().activities).toHaveLength(INITIAL_ACTIVITY.length);
  });

  it('lets an embedded task block be deleted when the workspace has no tasks', () => {
    let blocks: unknown[] = [];
    render(
      <NotionBlockEditor
        blocks={[
          { id: 'p', type: 'paragraph', content: 'Intro' },
          { id: 'e', type: 'task-embed', content: '', embeddedTaskKey: 'ORD-251' },
        ]}
        onChange={(next) => {
          blocks = next;
        }}
        tasks={[]}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Delete task embed' }));
    expect(blocks).toEqual([{ id: 'p', type: 'paragraph', content: 'Intro' }]);
  });
});
