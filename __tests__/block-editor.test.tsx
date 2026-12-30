import React, { useState } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BlockEditor } from '@/components/BlockEditor';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { blockText, headings, isAllowedAddress, isSameContent, toBlocks } from '@/lib/blocks';
import type { DocBlock } from '@/types/ordexa';
import { apiTask, AppProviders, mockApi, taskPage, TWO_WORKSPACES } from './helpers';

vi.mock('next/navigation', () => ({
  usePathname: () => '/docs',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

const MARKDOWN = `# Release plan

Ship **Friday**, see [the board](https://example.com/board).

1. Test
2. Deploy
   - Check the logs

- [x] Write notes
- [ ] Tell the team

| Step | Owner |
| --- | --- |
| Test | Sam |

\`\`\`ts
const ready = true;
\`\`\`
`;

const paragraph = (id: string, text: string): DocBlock => ({
  id,
  type: 'paragraph',
  props: {},
  content: text ? [{ type: 'text', text, styles: {} }] : [],
  children: [],
});

async function open(first: DocBlock[]) {
  mockApi({ ...TWO_WORKSPACES, 'GET /api/workspaces/1/tasks': taskPage([apiTask(1, 'WEB-1', { title: 'Fix login' })]) });
  const onChange = vi.fn<(blocks: DocBlock[]) => void>();
  let show: (blocks: DocBlock[]) => void = () => {};
  function Page() {
    const [blocks, setBlocks] = useState(first);
    show = setBlocks;
    const { status } = useWorkspaces();
    if (status !== 'ready') return null;
    return (
      <BlockEditor
        blocks={blocks}
        onChange={(next) => {
          onChange(next);
          setBlocks(next);
        }}
      />
    );
  }
  const { container } = render(
    <AppProviders>
      <Page />
    </AppProviders>
  );
  await waitFor(() => expect(container.querySelector('.bn-editor')).toBeInTheDocument(), { timeout: 10_000 });
  return {
    onChange,
    show: (blocks: DocBlock[]) => act(() => show(blocks)),
    paste: (data: Record<string, string>) =>
      act(async () => {
        fireEvent.paste(container.querySelector('.bn-editor')!, {
          clipboardData: { types: Object.keys(data), getData: (type: string) => data[type] ?? '', items: [], files: [] },
        });
      }),
    latest: () => onChange.mock.lastCall![0],
  };
}

beforeEach(() => {
  window.localStorage.clear();
});

describe('pasting Markdown', () => {
  const expectReleasePlan = (blocks: DocBlock[]) => {
    const types = blocks.map((block) => block.type).filter((type) => type !== 'paragraph');
    expect(types).toEqual([
      'heading', 'numberedListItem', 'numberedListItem', 'checkListItem', 'checkListItem', 'table', 'codeBlock',
    ]);
    const find = (type: string) => blocks.filter((block) => block.type === type);
    expect(find('paragraph')[0].content).toEqual([
      { type: 'text', text: 'Ship ', styles: {} },
      { type: 'text', text: 'Friday', styles: { bold: true } },
      { type: 'text', text: ', see ', styles: {} },
      expect.objectContaining({ type: 'link', href: 'https://example.com/board' }),
      { type: 'text', text: '.', styles: {} },
    ]);
    expect(find('numberedListItem')[1].children.map(blockText)).toEqual(['Check the logs']);
    expect(find('checkListItem').map((block) => block.props.checked)).toEqual([true, false]);
    expect(blockText(find('table')[0])).toBe('Step Owner Test Sam');
    expect(blockText(find('codeBlock')[0])).toBe('const ready = true;');
  };

  it('makes headings, lists, tables, code and formatted text out of it', async () => {
    const { paste, latest } = await open([paragraph('a', '')]);
    await paste({ 'text/plain': MARKDOWN });
    expectReleasePlan(latest());
  });

  it('does so too when it was copied from VS Code', async () => {
    const { paste, latest } = await open([paragraph('a', '')]);
    await paste({ 'text/plain': MARKDOWN, 'vscode-editor-data': JSON.stringify({ mode: 'markdown' }) });
    expectReleasePlan(latest());
  });

  it('leaves out links and images that the API refuses', async () => {
    const { paste, latest } = await open([paragraph('a', '')]);
    await paste({
      'text/html': '<p>Before</p><p><a href="javascript:alert(1)">Click</a></p><img src="data:image/png;base64,AAAA"><p>After</p>',
    });
    const saved = JSON.stringify(latest());
    expect(saved).toContain('Click');
    expect(saved).toContain('After');
    expect(saved).not.toContain('javascript:');
    expect(saved).not.toContain('data:image');
  });
});

describe('the editor and the saved page', () => {
  it('does not save a page that was only opened, in either format', async () => {
    const { onChange } = await open(
      toBlocks([
        { id: 'a', type: 'heading1', content: 'Plan' },
        { id: 'b', type: 'checklist', content: '', checklistItems: [{ id: 'c', text: 'Test', checked: true }] },
        { id: 'd', type: 'code', content: 'a = 1\nb = 2', language: 'python' },
        { id: 'e', type: 'divider', content: '' },
        { id: 'f', type: 'callout', content: 'Careful', calloutTitle: 'Note' },
        { id: 'g', type: 'task-embed', content: '', embeddedTaskKey: 'WEB-1' },
      ])
    );
    expect(await screen.findByRole('button', { name: 'Fix login' })).toBeInTheDocument();
    expect(screen.getByText('Careful')).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('shows a version that came from somewhere else, without saving it again', async () => {
    const { show, onChange } = await open([paragraph('a', 'Mine')]);
    show([paragraph('a', 'Theirs')]);
    expect(await screen.findByText('Theirs')).toBeInTheDocument();
    expect(screen.queryByText('Mine')).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('never shows another task in place of one that is missing', async () => {
    await open(toBlocks([{ id: 'e', type: 'task-embed', content: '', embeddedTaskKey: 'ORD-251' }]));
    expect(await screen.findByText("ORD-251 isn't in this workspace")).toBeInTheDocument();
    expect(screen.queryByText('Fix login')).not.toBeInTheDocument();
  });
});

describe('pages of the first editor', () => {
  it('keep everything that was written', () => {
    const blocks = toBlocks([
      { id: 'a', type: 'heading2', content: 'Plan' },
      { id: 'b', type: 'bullet', content: 'One' },
      { id: 'c', type: 'checklist', content: '', checklistItems: [
        { id: 'c1', text: 'Test', checked: true },
        { id: 'c2', text: 'Deploy', checked: false },
      ] },
      { id: 'd', type: 'code', content: 'a = 1', language: 'python' },
      { id: 'e', type: 'callout', content: 'Careful', calloutTitle: 'Note' },
      { id: 'f', type: 'task-embed', content: '', embeddedTaskKey: 'WEB-1' },
      { id: 'g', type: 'paragraph', content: '' },
    ]);
    expect(blocks.map(({ id, type, props }) => ({ id, type, props }))).toEqual([
      { id: 'a', type: 'heading', props: { level: 2 } },
      { id: 'b', type: 'bulletListItem', props: {} },
      { id: 'c1', type: 'checkListItem', props: { checked: true } },
      { id: 'c2', type: 'checkListItem', props: { checked: false } },
      { id: 'd', type: 'codeBlock', props: { language: 'python' } },
      { id: 'e', type: 'callout', props: {} },
      { id: 'f', type: 'taskEmbed', props: { taskKey: 'WEB-1' } },
      { id: 'g', type: 'paragraph', props: {} },
    ]);
    expect(blocks.map(blockText)).toEqual(['Plan', 'One', 'Test', 'Deploy', 'a = 1', 'Note\nCareful', '', '']);
    expect(headings(blocks)).toEqual([{ id: 'a', text: 'Plan' }]);
  });

  it('are only converted once', () => {
    const blocks = [paragraph('a', 'Hello'), { id: 'b', type: 'divider', props: {}, children: [] } as DocBlock];
    expect(toBlocks(blocks)).toEqual(blocks);
  });
});

describe('isSameContent', () => {
  it('ignores what a trip to the API changes', () => {
    expect(isSameContent({ a: 1, props: {}, width: undefined }, { width: null, props: [], a: 1 })).toBe(true);
  });

  it('sees every other change', () => {
    expect(isSameContent([paragraph('a', 'One')], [paragraph('a', 'Two')])).toBe(false);
    expect(isSameContent([paragraph('a', 'One')], [paragraph('a', 'One'), paragraph('b', '')])).toBe(false);
    expect(isSameContent({ checked: false }, {})).toBe(false);
  });
});

it.each([
  ['https://example.com', true],
  ['mailto:sam@example.com', true],
  ['/docs', true],
  ['#part', true],
  ['java\nscript:alert(1)', false],
  ['data:image/png;base64,AAAA', false],
  ['ftp://example.com', false],
])('isAllowedAddress(%j) is %s', (address, expected) => {
  expect(isAllowedAddress(address)).toBe(expected);
});
