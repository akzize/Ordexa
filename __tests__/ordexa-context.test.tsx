import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { OrdexaProvider, useOrdexa } from '@/context/OrdexaContext';

function ContextHarness() {
  const {
    activeWorkspace,
    switchWorkspace,
    workspaceTasks,
    createTask,
    toggleTaskComplete,
    createDocPage,
    activeDoc,
  } = useOrdexa();

  const firstTask = workspaceTasks[0];

  return (
    <div>
      <span data-testid="active-ws">{activeWorkspace.id}</span>
      <span data-testid="task-count">{workspaceTasks.length}</span>
      <span data-testid="first-task-done">{firstTask?.completed ? 'done' : 'open'}</span>
      <span data-testid="active-doc-kind">{activeDoc?.docKind || 'none'}</span>
      <span data-testid="active-doc-title">{activeDoc?.title || ''}</span>

      <button type="button" onClick={() => switchWorkspace('ws-northstar')}>
        Switch Northstar
      </button>
      <button
        type="button"
        onClick={() =>
          createTask({
            title: 'Write unit tests',
            description: 'Add Vitest coverage',
            projectId: 'proj-core',
            priority: 'High',
            kind: 'task',
            dueLabel: 'Today',
          })
        }
      >
        Add Task
      </button>
      <button type="button" onClick={() => firstTask && toggleTaskComplete(firstTask.id)}>
        Toggle First
      </button>
      <button type="button" onClick={() => createDocPage('Sprint Retro', 'journal')}>
        Add Journal
      </button>
    </div>
  );
}

describe('OrdexaContext', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('switches workspaces and mutates tasks and docs cleanly', async () => {
    render(
      <OrdexaProvider>
        <ContextHarness />
      </OrdexaProvider>
    );

    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByTestId('active-ws')).toHaveTextContent('ws-acme');
    const initialCount = Number(screen.getByTestId('task-count').textContent);

    fireEvent.click(screen.getByRole('button', { name: 'Add Task' }));
    expect(Number(screen.getByTestId('task-count').textContent)).toBe(initialCount + 1);

    const beforeDone = screen.getByTestId('first-task-done').textContent;
    fireEvent.click(screen.getByRole('button', { name: 'Toggle First' }));
    expect(screen.getByTestId('first-task-done').textContent).not.toBe(beforeDone);

    fireEvent.click(screen.getByRole('button', { name: 'Add Journal' }));
    expect(screen.getByTestId('active-doc-kind')).toHaveTextContent('journal');
    expect(screen.getByTestId('active-doc-title')).toHaveTextContent('Sprint Retro');

    fireEvent.click(screen.getByRole('button', { name: 'Switch Northstar' }));
    expect(screen.getByTestId('active-ws')).toHaveTextContent('ws-northstar');
  });
});
