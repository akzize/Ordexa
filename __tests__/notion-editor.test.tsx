import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NotionBlockEditor } from '@/components/NotionBlockEditor';
import { DocBlock, TaskItem } from '@/types/ordexa';

describe('NotionBlockEditor', () => {
  it('filters slash commands as user types and converts block to Heading 1 on Enter', () => {
    function EditorHarness() {
      const [blocks, setBlocks] = useState<DocBlock[]>([
        { id: 'b-1', type: 'paragraph', content: '' },
      ]);

      return (
        <div>
          <NotionBlockEditor blocks={blocks} onChange={setBlocks} tasks={[]} />
          <span data-testid="block-type">{blocks[0]?.type}</span>
        </div>
      );
    }

    render(<EditorHarness />);

    const input = screen.getByPlaceholderText("Type '/' for commands, or start writing...");
    fireEvent.change(input, { target: { value: '/h1', selectionStart: 3 } });

    expect(screen.getByText('Heading 1')).toBeInTheDocument();
    expect(screen.queryByText('Callout')).not.toBeInTheDocument();

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(screen.getByTestId('block-type')).toHaveTextContent('heading1');
  });

  it('gives long text and line breaks more than one row, in every kind of text block', () => {
    const long = 'A sentence that is too long for one row, '.repeat(4);
    const text = 'First line\n\nThird line';
    const blocks: DocBlock[] = [
      ...(['heading1', 'heading2', 'paragraph', 'bullet', 'quote', 'callout'] as const).map((type) => ({
        id: type,
        type,
        content: text,
      })),
      { id: 'long', type: 'bullet', content: long },
      { id: 'list', type: 'checklist', content: '', checklistItems: [{ id: 'item', text: long, checked: false }] },
    ];
    render(<NotionBlockEditor blocks={blocks} onChange={() => {}} tasks={[]} />);

    const boxes = screen.getAllByRole<HTMLTextAreaElement>('textbox').filter((box) => [text, long].includes(box.value));
    expect(boxes).toHaveLength(8);
    for (const box of boxes) {
      expect(box.rows).toBeGreaterThanOrEqual(3);
      expect(box).toHaveClass('field-sizing-content');
    }
  });

  it('still starts a new list item on Enter', () => {
    const onChange = vi.fn();
    render(<NotionBlockEditor blocks={[{ id: 'a', type: 'bullet', content: 'One' }]} onChange={onChange} tasks={[]} />);
    const notPrevented = fireEvent.keyDown(screen.getByDisplayValue('One'), { key: 'Enter' });
    expect(notPrevented).toBe(false);
    expect(onChange.mock.lastCall?.[0]).toMatchObject([
      { type: 'bullet', content: 'One' },
      { type: 'bullet', content: '' },
    ]);
  });

  it('toggles checklist item state via shadcn Checkbox', () => {
    function ChecklistHarness() {
      const [blocks, setBlocks] = useState<DocBlock[]>([
        {
          id: 'c-1',
          type: 'checklist',
          content: '',
          checklistItems: [{ id: 'chk-1', text: 'Verify Vitest run', checked: false }],
        },
      ]);

      return (
        <div>
          <NotionBlockEditor blocks={blocks} onChange={setBlocks} tasks={[]} />
          <span data-testid="todo-done">
            {blocks[0]?.checklistItems?.[0]?.checked ? 'true' : 'false'}
          </span>
        </div>
      );
    }

    render(<ChecklistHarness />);

    expect(screen.getByTestId('todo-done')).toHaveTextContent('false');
    const checkbox = screen.getByRole('checkbox');
    fireEvent.click(checkbox);
    expect(screen.getByTestId('todo-done')).toHaveTextContent('true');
  });

  it('never shows another task in place of one that is missing', () => {
    const task = { key: 'WEB-1', title: 'Unrelated', status: 'todo', dueDate: null } as TaskItem;
    render(
      <NotionBlockEditor
        blocks={[{ id: 'e', type: 'task-embed', content: '', embeddedTaskKey: 'ORD-251' }]}
        onChange={() => {}}
        tasks={[task]}
      />
    );
    expect(screen.getByText("ORD-251 isn't in this workspace")).toBeInTheDocument();
    expect(screen.queryByText('Unrelated')).not.toBeInTheDocument();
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
