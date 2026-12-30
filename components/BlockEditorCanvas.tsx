'use client';

import '@blocknote/mantine/style.css';

import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  BlockNoteSchema,
  defaultBlockSpecs,
  filterSuggestionItems,
  insertOrUpdateBlockForSlashMenu,
  type Dictionary,
  type PartialBlock,
} from '@blocknote/core';
import { SuggestionMenu } from '@blocknote/core/extensions';
import { en, fr } from '@blocknote/core/locales';
import { BlockNoteView } from '@blocknote/mantine';
import {
  createReactBlockSpec,
  getDefaultReactSlashMenuItems,
  SuggestionMenuController,
  useCreateBlockNote,
} from '@blocknote/react';
import { CheckCircle2, ExternalLink, Lightbulb } from 'lucide-react';
import type { BlockEditorProps } from '@/components/BlockEditor';
import { StyledSelect } from '@/components/ui/select';
import { useOrdexa } from '@/context/OrdexaContext';
import { useTasks } from '@/context/TaskContext';
import { allBlocks, isAllowedAddress, isSameContent } from '@/lib/blocks';
import { getT, useLocale, useT, type Locale } from '@/lib/i18n';
import { dueLabel, STATUS_LABELS } from '@/lib/tasks';
import { useTransitionRouter } from '@/lib/useTransitionRouter';
import type { DocBlock } from '@/types/ordexa';

function TaskCard({ taskKey, onChoose }: { taskKey: string; onChoose: (key: string) => void }) {
  const t = useT();
  const router = useTransitionRouter();
  const { tasks } = useTasks();
  const { openTaskDrawer } = useOrdexa();
  const task = tasks.find((item) => item.key === taskKey);

  return (
    <div
      contentEditable={false}
      className="w-full my-1 p-3 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border hover:border-lavender flex flex-wrap items-center justify-between gap-3 transition-colors"
    >
      {task ? (
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <CheckCircle2 className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0" />
          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => openTaskDrawer(task.key)}
              className="text-left font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary block truncate w-full"
            >
              {task.title}
            </button>
            <span className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
              {task.key} · {t(STATUS_LABELS[task.status])} · {dueLabel(task.dueDate)}
            </span>
          </div>
        </div>
      ) : (
        <span className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
          {tasks.length === 0
            ? t('No tasks in this workspace to link yet')
            : taskKey
              ? t("{key} isn't in this workspace", { key: taskKey })
              : t('Choose a task to link')}
        </span>
      )}
      <div className="flex items-center gap-2 shrink-0">
        {tasks.length > 0 && (
          <StyledSelect
            ariaLabel={t('Choose linked task')}
            size="xs"
            value={task?.key ?? ''}
            placeholder={t('Choose task')}
            onValueChange={onChoose}
            className="min-w-[100px] bg-light-surface-container dark:bg-dark-surface-container"
            options={tasks.map((item) => ({ value: item.key, label: item.key }))}
          />
        )}
        {task && (
          <button
            type="button"
            onClick={() => router.push(`/tasks/${task.key}`)}
            title={t('Open as page')}
            aria-label={t('Open {key} as page', { key: task.key })}
            className="p-1.5 rounded-lg bg-primary-container/70 text-on-primary-container hover:bg-primary-container transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

const taskEmbed = createReactBlockSpec(
  { type: 'taskEmbed', propSchema: { taskKey: { default: '' } }, content: 'none' },
  {
    render: ({ block, editor }) => (
      <TaskCard
        taskKey={block.props.taskKey}
        onChoose={(taskKey) => editor.updateBlock(block, { type: 'taskEmbed', props: { taskKey } })}
      />
    ),
    // For other apps. It is rendered outside this app, where the tasks can't be read.
    toExternalHTML: ({ block }) => <p>{block.props.taskKey}</p>,
  }
);

const callout = createReactBlockSpec(
  { type: 'callout', propSchema: {}, content: 'inline' },
  {
    render: ({ contentRef }) => (
      <div className="w-full my-1 p-3 rounded-xl bg-sky-container/60 dark:bg-dark-surface-container border border-sky/40 flex items-start gap-2.5">
        <span contentEditable={false}>
          <Lightbulb className="w-5 h-5 mt-0.5 text-sky shrink-0" />
        </span>
        <div ref={contentRef} className="min-w-0 flex-1" />
      </div>
    ),
    toExternalHTML: ({ contentRef }) => <p ref={contentRef} />,
  }
);

// Audio, video and other files are left out: Ordexa has nowhere to upload them, and the API refuses them.
const schema = BlockNoteSchema.create({
  blockSpecs: {
    paragraph: defaultBlockSpecs.paragraph,
    heading: defaultBlockSpecs.heading,
    bulletListItem: defaultBlockSpecs.bulletListItem,
    numberedListItem: defaultBlockSpecs.numberedListItem,
    checkListItem: defaultBlockSpecs.checkListItem,
    toggleListItem: defaultBlockSpecs.toggleListItem,
    quote: defaultBlockSpecs.quote,
    codeBlock: defaultBlockSpecs.codeBlock,
    table: defaultBlockSpecs.table,
    divider: defaultBlockSpecs.divider,
    image: defaultBlockSpecs.image,
    callout: callout(),
    taskEmbed: taskEmbed(),
  },
});

type Editor = typeof schema.BlockNoteEditor;
type EditorBlock = PartialBlock<typeof schema.blockSchema, typeof schema.inlineContentSchema, typeof schema.styleSchema>;

const DICTIONARIES: Record<Locale, Dictionary> = { en, fr };

/** The editor needs at least one block. */
function toEditorBlocks(blocks: DocBlock[]): EditorBlock[] {
  return blocks.length > 0 ? (blocks as EditorBlock[]) : [{ type: 'paragraph' }];
}

/** VS Code says which language it copied from. The editor would show copied Markdown as a block of code. */
function isMarkdownFromVSCode(data: DataTransfer): boolean {
  try {
    return JSON.parse(data.getData('vscode-editor-data') || '{}').mode === 'markdown';
  } catch {
    return false;
  }
}

function slashMenuItems(editor: Editor) {
  const t = getT();
  const { group } = editor.dictionary.slash_menu.paragraph;
  const items = [
    ...getDefaultReactSlashMenuItems(editor),
    {
      title: t('Callout'),
      subtext: t('Highlight a note or a warning'),
      aliases: ['callout', 'note', 'info', 'tip', 'alert', 'warning'],
      group,
      icon: <Lightbulb size={18} />,
      onItemClick: () => insertOrUpdateBlockForSlashMenu(editor, { type: 'callout' }),
    },
    {
      title: t('Link task'),
      subtext: t('Embed a live workspace task or bug'),
      aliases: ['task', 'embed', 'issue', 'link', 'ticket'],
      group,
      icon: <CheckCircle2 size={18} />,
      onItemClick: () => insertOrUpdateBlockForSlashMenu(editor, { type: 'taskEmbed' }),
    },
  ];
  // The menu shows a heading each time the group changes, so items of one group must stand together.
  const groups = [...new Set(items.map((item) => item.group))];
  return groups.flatMap((name) => items.filter((item) => item.group === name));
}

export default function BlockEditorCanvas({ blocks, onChange, insertSignal = 0 }: BlockEditorProps) {
  const locale = useLocale();
  const { theme, showToast } = useOrdexa();
  // What the editor shows, as this component last gave it to the editor or got it from there.
  const shown = useRef(blocks);
  const isReplacing = useRef(false);
  const handledSignal = useRef(insertSignal);

  const editor = useCreateBlockNote(
    {
      schema,
      dictionary: DICTIONARIES[locale],
      initialContent: toEditorBlocks(blocks),
      setIdAttribute: true,
      tables: { headers: true, splitCells: true, cellBackgroundColor: true, cellTextColor: true },
      links: { isValidLink: isAllowedAddress },
      pasteHandler: ({ event, editor: target, defaultPasteHandler }) => {
        const data = event.clipboardData;
        if (data && isMarkdownFromVSCode(data)) {
          target.pasteMarkdown(data.getData('text/plain'));
          return true;
        }
        if (data && data.types.length > 0 && data.types.every((type) => type === 'Files')) {
          showToast(getT()("Images can't be uploaded yet. Add them by their web address."));
          return true;
        }
        return defaultPasteHandler();
      },
    },
    [locale]
  );

  // Content that did not come from typing here, such as a teammate's version after a conflict. Before the screen is
  // painted, so that nothing can be typed in between and lost.
  useLayoutEffect(() => {
    if (shown.current === blocks) return;
    const isSame = isSameContent(shown.current, blocks);
    shown.current = blocks;
    if (isSame) return;
    isReplacing.current = true;
    try {
      editor.replaceBlocks(editor.document, toEditorBlocks(blocks));
    } finally {
      isReplacing.current = false;
    }
  }, [editor, blocks]);

  useEffect(() => {
    if (handledSignal.current === insertSignal) return;
    handledSignal.current = insertSignal;
    const last = editor.document[editor.document.length - 1];
    const isEmpty = Array.isArray(last.content) && last.content.length === 0;
    const target = isEmpty ? last : editor.insertBlocks([{ type: 'paragraph' }], last, 'after')[0];
    editor.focus();
    editor.setTextCursorPosition(target);
    editor.getExtension(SuggestionMenu)?.openSuggestionMenu('/');
  }, [editor, insertSignal]);

  const handleChange = () => {
    // Only what the person changes is saved, not what the page was replaced with.
    if (isReplacing.current) return;
    const document = editor.document as DocBlock[];
    // Pasted pages can hold an image inside its address. The API refuses those, and then the page would never be saved.
    const embedded = allBlocks(document).filter(
      (block) => block.type === 'image' && !isAllowedAddress(String(block.props?.url ?? ''))
    );
    if (embedded.length > 0) {
      // This changes the document again, and so calls this function again.
      editor.removeBlocks(embedded.map((block) => block.id));
      showToast(getT()("Images can't be uploaded yet. Add them by their web address."));
      return;
    }
    shown.current = document;
    onChange(document);
  };

  const getItems = useMemo(
    () => async (query: string) => filterSuggestionItems(slashMenuItems(editor), query),
    [editor]
  );

  return (
    <BlockNoteView editor={editor} theme={theme} onChange={handleChange} slashMenu={false} className="ordexa-editor">
      <SuggestionMenuController triggerCharacter="/" getItems={getItems} />
    </BlockNoteView>
  );
}
