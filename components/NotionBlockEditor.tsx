'use client';

import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  CheckSquare,
  Code2,
  Copy,
  ExternalLink,
  Lightbulb,
  List,
  Minus,
  Plus,
  Quote,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { DocBlock, DocBlockType, TaskItem } from '@/types/ordexa';
import { Checkbox } from '@/components/ui/checkbox';
import { StyledSelect } from '@/components/ui/select';
import { useT, type Message } from '@/lib/i18n';
import { dueLabel, STATUS_LABELS } from '@/lib/tasks';

interface SlashCommandOption {
  type: DocBlockType;
  label: Message;
  description: Message;
  keywords: string[];
  badge?: string;
  badgeTone: string;
  icon?: 'bullet' | 'checklist' | 'callout' | 'quote' | 'code' | 'divider' | 'task-embed';
}

const SLASH_COMMANDS: SlashCommandOption[] = [
  {
    type: 'heading1',
    label: 'Heading 1',
    description: 'Large section heading',
    keywords: ['h1', 'heading1', 'heading 1', 'title', 'header', 'large'],
    badge: 'H1',
    badgeTone: 'bg-primary-container text-on-primary-container',
  },
  {
    type: 'heading2',
    label: 'Heading 2',
    description: 'Medium section heading',
    keywords: ['h2', 'heading2', 'heading 2', 'subtitle', 'section'],
    badge: 'H2',
    badgeTone: 'bg-primary-container/70 text-on-primary-container',
  },
  {
    type: 'paragraph',
    label: 'Text',
    description: 'Plain paragraph block',
    keywords: ['text', 'paragraph', 'p', 'plain', 'body'],
    badge: '¶',
    badgeTone: 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface',
  },
  {
    type: 'bullet',
    label: 'Bulleted list',
    description: 'Create a simple bulleted list',
    keywords: ['bullet', 'list', 'ul', 'bullets', 'points'],
    badgeTone: 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface',
    icon: 'bullet',
  },
  {
    type: 'checklist',
    label: 'To-do list',
    description: 'Track steps with interactive checkboxes',
    keywords: ['todo', 'to-do', 'checklist', 'checkbox', 'check', 'tasks'],
    badgeTone: 'bg-amber-container text-on-amber-container',
    icon: 'checklist',
  },
  {
    type: 'callout',
    label: 'Callout',
    description: 'Highlighted security, spec, or context note',
    keywords: ['callout', 'note', 'info', 'tip', 'alert', 'warning'],
    badgeTone: 'bg-sky-container text-on-sky-container',
    icon: 'callout',
  },
  {
    type: 'quote',
    label: 'Quote',
    description: 'Capture a quote or key excerpt',
    keywords: ['quote', 'blockquote', 'excerpt', 'citation'],
    badgeTone: 'bg-primary-container/60 text-on-primary-container',
    icon: 'quote',
  },
  {
    type: 'code',
    label: 'Code',
    description: 'Monospace code snippet with copy',
    keywords: ['code', 'snippet', 'typescript', 'javascript', 'pre', 'block'],
    badgeTone: 'bg-mint-container text-on-mint-container',
    icon: 'code',
  },
  {
    type: 'divider',
    label: 'Divider',
    description: 'Visually divide sections',
    keywords: ['divider', 'hr', 'line', 'separator', 'rule'],
    badgeTone: 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-muted dark:text-dark-on-surface-muted',
    icon: 'divider',
  },
  {
    type: 'task-embed',
    label: 'Link task',
    description: 'Embed a live workspace task or bug',
    keywords: ['task', 'embed', 'issue', 'link', 'ticket'],
    badgeTone: 'bg-sky-container text-on-sky-container',
    icon: 'task-embed',
  },
];

interface SlashState {
  blockId: string;
  query: string;
  triggerType: 'inline' | 'button';
  slashStartIndex: number;
  slashEndIndex: number;
}

interface NotionBlockEditorProps {
  blocks: DocBlock[];
  onChange: (blocks: DocBlock[]) => void;
  tasks: TaskItem[];
  onOpenTaskDrawer?: (taskKey: string) => void;
  onNavigateTaskPage?: (taskKey: string) => void;
  externalSlashSignal?: number;
  showToast?: (msg: string) => void;
  showToolbar?: boolean;
  compact?: boolean;
}

function createEmptyBlock(type: DocBlockType, defaultTaskKey?: string): DocBlock {
  const uid = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  return {
    id: `blk-${uid}`,
    type,
    content: '',
    calloutTitle: type === 'callout' ? 'Note' : undefined,
    language: type === 'code' ? 'typescript' : undefined,
    embeddedTaskKey: type === 'task-embed' ? defaultTaskKey : undefined,
    checklistItems:
      type === 'checklist'
        ? [{ id: `chk-${uid}`, text: '', checked: false }]
        : undefined,
  };
}

/**
 * The boxes grow with their text through `field-sizing-content`. This estimate
 * is only used by browsers without it: Safari before 26.2 and Firefox before 152.
 */
function rowsFor(text: string, charactersPerRow: number): number {
  return text.split('\n').reduce((rows, line) => rows + Math.max(1, Math.ceil(line.length / charactersPerRow)), 0);
}

export function NotionBlockEditor({
  blocks,
  onChange,
  tasks,
  onOpenTaskDrawer,
  onNavigateTaskPage,
  externalSlashSignal = 0,
  showToast,
  showToolbar = true,
  compact = false,
}: NotionBlockEditorProps) {
  const t = useT();
  const [slashState, setSlashState] = useState<SlashState | null>(null);
  const [activeSlashIdx, setActiveSlashIdx] = useState(0);
  const [pendingFocusId, setPendingFocusId] = useState<string | null>(null);

  const inputRefs = useRef<Record<string, HTMLInputElement | HTMLTextAreaElement | null>>({});
  const checklistInputRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});
  const slashSearchRef = useRef<HTMLInputElement | null>(null);
  const slashMenuListRef = useRef<HTMLDivElement | null>(null);
  const prevSignalRef = useRef(externalSlashSignal);

  const safeBlocks = useMemo(() => {
    if (blocks.length > 0) return blocks;
    return [createEmptyBlock('paragraph', tasks[0]?.key)];
  }, [blocks, tasks]);

  const filteredCommands = useMemo(() => {
    if (!slashState) return SLASH_COMMANDS;
    const q = slashState.query.trim().toLowerCase();
    if (!q) return SLASH_COMMANDS;
    return SLASH_COMMANDS.filter(
      (cmd) =>
        t(cmd.label).toLowerCase().includes(q) ||
        t(cmd.description).toLowerCase().includes(q) ||
        cmd.keywords.some((k) => k.includes(q))
    );
  }, [slashState, t]);

  const clampedSlashIdx =
    filteredCommands.length === 0 ? 0 : Math.min(activeSlashIdx, filteredCommands.length - 1);

  // Focus newly created/converted block immediately so user can type right away
  useEffect(() => {
    if (!pendingFocusId) return;
    const raf = requestAnimationFrame(() => {
      const target = inputRefs.current[pendingFocusId] || checklistInputRefs.current[pendingFocusId];
      if (target) {
        target.focus();
        if ('setSelectionRange' in target) {
          const len = target.value.length;
          target.setSelectionRange(len, len);
        }
      }
      setPendingFocusId(null);
    });
    return () => cancelAnimationFrame(raf);
  }, [pendingFocusId, safeBlocks]);

  // Open slash menu from parent "/ Insert block" button
  useEffect(() => {
    if (externalSlashSignal === prevSignalRef.current) return;
    prevSignalRef.current = externalSlashSignal;
    const lastBlock = safeBlocks[safeBlocks.length - 1];
    Promise.resolve().then(() => {
      setSlashState({
        blockId: lastBlock.id,
        query: '',
        triggerType: 'button',
        slashStartIndex: 0,
        slashEndIndex: 0,
      });
      setActiveSlashIdx(0);
    });
  }, [externalSlashSignal, safeBlocks]);

  // Focus slash filter input when opened via button
  useEffect(() => {
    if (slashState?.triggerType === 'button') {
      const raf = requestAnimationFrame(() => {
        slashSearchRef.current?.focus();
      });
      return () => cancelAnimationFrame(raf);
    }
  }, [slashState?.triggerType, slashState?.blockId]);

  // Keep active slash item scrolled into view
  useEffect(() => {
    if (!slashState || !slashMenuListRef.current) return;
    const item = slashMenuListRef.current.querySelector<HTMLElement>(`[data-slash-idx="${clampedSlashIdx}"]`);
    if (item && typeof item.scrollIntoView === 'function') {
      item.scrollIntoView({ block: 'nearest' });
    }
  }, [clampedSlashIdx, slashState]);

  // Dismiss slash menu when clicking outside
  useEffect(() => {
    if (!slashState) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('[data-slash-menu="true"]')) return;
      setSlashState(null);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [slashState]);

  const updateBlock = (blockId: string, patch: Partial<DocBlock>) => {
    const next = safeBlocks.map((b) => (b.id === blockId ? { ...b, ...patch } : b));
    onChange(next);
  };

  const insertBlockAfter = (afterBlockId: string | null, type: DocBlockType) => {
    const fresh = createEmptyBlock(type, tasks[0]?.key);
    let next: DocBlock[];
    if (!afterBlockId) {
      next = [...safeBlocks, fresh];
    } else {
      const idx = safeBlocks.findIndex((b) => b.id === afterBlockId);
      next = [...safeBlocks];
      next.splice(idx >= 0 ? idx + 1 : next.length, 0, fresh);
    }
    if (type === 'divider') {
      const afterDivider = createEmptyBlock('paragraph', tasks[0]?.key);
      const divIdx = next.findIndex((b) => b.id === fresh.id);
      next.splice(divIdx + 1, 0, afterDivider);
      onChange(next);
      setPendingFocusId(afterDivider.id);
    } else {
      onChange(next);
      if (type === 'checklist' && fresh.checklistItems?.[0]) {
        setPendingFocusId(fresh.checklistItems[0].id);
      } else {
        setPendingFocusId(fresh.id);
      }
    }
  };

  const applySlashCommand = (type: DocBlockType) => {
    if (!slashState) return;
    const targetBlock = safeBlocks.find((b) => b.id === slashState.blockId);
    if (!targetBlock) {
      setSlashState(null);
      return;
    }

    // If opened from toolbar/gutter button -> append a fresh empty block after targetBlock
    if (slashState.triggerType === 'button') {
      setSlashState(null);
      insertBlockAfter(targetBlock.id, type);
      return;
    }

    // Inline slash typed inside targetBlock
    const raw = targetBlock.content;
    const before = raw.slice(0, slashState.slashStartIndex);
    const after = raw.slice(slashState.slashEndIndex);
    const remainingText = `${before}${after}`.trim();

    setSlashState(null);

    if (remainingText.length === 0) {
      // Transform the current block in-place into the selected block type with empty content so user types right away!
      const converted = createEmptyBlock(type, tasks[0]?.key);
      const nextBlock: DocBlock = { ...converted, id: targetBlock.id };
      const idx = safeBlocks.findIndex((b) => b.id === targetBlock.id);
      const next = safeBlocks.map((b) => (b.id === targetBlock.id ? nextBlock : b));

      if (type === 'divider') {
        const trailing = createEmptyBlock('paragraph', tasks[0]?.key);
        next.splice(idx + 1, 0, trailing);
        onChange(next);
        setPendingFocusId(trailing.id);
      } else {
        onChange(next);
        if (type === 'checklist' && nextBlock.checklistItems?.[0]) {
          setPendingFocusId(nextBlock.checklistItems[0].id);
        } else {
          setPendingFocusId(nextBlock.id);
        }
      }
      return;
    }

    // Current block had existing content before "/query": strip "/query" from current block, insert new block below & focus it
    const cleanedCurrent = `${before.replace(/\s+$/, '')}${after ? ` ${after.trimStart()}` : ''}`;
    const fresh = createEmptyBlock(type, tasks[0]?.key);
    const idx = safeBlocks.findIndex((b) => b.id === targetBlock.id);
    const next = safeBlocks.map((b) => (b.id === targetBlock.id ? { ...b, content: cleanedCurrent } : b));
    next.splice(idx + 1, 0, fresh);

    if (type === 'divider') {
      const trailing = createEmptyBlock('paragraph', tasks[0]?.key);
      next.splice(idx + 2, 0, trailing);
      onChange(next);
      setPendingFocusId(trailing.id);
    } else {
      onChange(next);
      if (type === 'checklist' && fresh.checklistItems?.[0]) {
        setPendingFocusId(fresh.checklistItems[0].id);
      } else {
        setPendingFocusId(fresh.id);
      }
    }
  };

  const deleteBlock = (blockId: string) => {
    const idx = safeBlocks.findIndex((b) => b.id === blockId);
    if (safeBlocks.length <= 1) {
      const fresh = createEmptyBlock('paragraph', tasks[0]?.key);
      onChange([fresh]);
      setPendingFocusId(fresh.id);
      return;
    }
    const prevBlock = safeBlocks[Math.max(0, idx - 1)];
    const next = safeBlocks.filter((b) => b.id !== blockId);
    onChange(next);
    if (prevBlock && prevBlock.id !== blockId) {
      setPendingFocusId(prevBlock.id);
    }
  };

  const moveBlock = (blockId: string, dir: -1 | 1) => {
    const idx = safeBlocks.findIndex((b) => b.id === blockId);
    const targetIdx = idx + dir;
    if (idx < 0 || targetIdx < 0 || targetIdx >= safeBlocks.length) return;
    const next = [...safeBlocks];
    const [item] = next.splice(idx, 1);
    next.splice(targetIdx, 0, item);
    onChange(next);
  };

  const handleTextChange = (
    block: DocBlock,
    val: string,
    caretPos: number | null
  ) => {
    // Markdown quick shortcuts at start of paragraph when typing trailing space
    if (block.type === 'paragraph') {
      if (val === '# ') {
        const nextBlock: DocBlock = { ...block, type: 'heading1', content: '' };
        onChange(safeBlocks.map((b) => (b.id === block.id ? nextBlock : b)));
        setSlashState(null);
        setPendingFocusId(block.id);
        return;
      }
      if (val === '## ') {
        const nextBlock: DocBlock = { ...block, type: 'heading2', content: '' };
        onChange(safeBlocks.map((b) => (b.id === block.id ? nextBlock : b)));
        setSlashState(null);
        setPendingFocusId(block.id);
        return;
      }
      if (val === '- ' || val === '* ') {
        const nextBlock: DocBlock = { ...block, type: 'bullet', content: '' };
        onChange(safeBlocks.map((b) => (b.id === block.id ? nextBlock : b)));
        setSlashState(null);
        setPendingFocusId(block.id);
        return;
      }
      if (val === '> ') {
        const nextBlock: DocBlock = { ...block, type: 'quote', content: '' };
        onChange(safeBlocks.map((b) => (b.id === block.id ? nextBlock : b)));
        setSlashState(null);
        setPendingFocusId(block.id);
        return;
      }
      if (val === '[] ') {
        const converted = createEmptyBlock('checklist', tasks[0]?.key);
        const nextBlock: DocBlock = { ...converted, id: block.id };
        onChange(safeBlocks.map((b) => (b.id === block.id ? nextBlock : b)));
        setSlashState(null);
        if (nextBlock.checklistItems?.[0]) setPendingFocusId(nextBlock.checklistItems[0].id);
        return;
      }
      if (val === '--- ') {
        const idx = safeBlocks.findIndex((b) => b.id === block.id);
        const trailing = createEmptyBlock('paragraph', tasks[0]?.key);
        const next = safeBlocks.map((b) =>
          b.id === block.id ? { ...b, type: 'divider' as DocBlockType, content: '' } : b
        );
        next.splice(idx + 1, 0, trailing);
        onChange(next);
        setSlashState(null);
        setPendingFocusId(trailing.id);
        return;
      }
    }

    // Detect inline "/" slash command before caret
    const pos = caretPos ?? val.length;
    const beforeCaret = val.slice(0, pos);
    const slashMatch = beforeCaret.match(/(?:^|\s)(\/([^\n]{0,24}))$/);

    if (slashMatch) {
      const fullSlashToken = slashMatch[1];
      const query = slashMatch[2];
      const slashStartIndex = beforeCaret.length - fullSlashToken.length;
      setSlashState({
        blockId: block.id,
        query,
        triggerType: 'inline',
        slashStartIndex,
        slashEndIndex: pos,
      });
      setActiveSlashIdx(0);
    } else if (slashState?.blockId === block.id && slashState.triggerType === 'inline') {
      setSlashState(null);
    }

    updateBlock(block.id, { content: val });
  };

  const handleBlockKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>,
    block: DocBlock
  ) => {
    const isSlashActiveForThisBlock =
      slashState?.blockId === block.id && slashState.triggerType === 'inline';

    if (isSlashActiveForThisBlock) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (filteredCommands.length > 0) {
          setActiveSlashIdx((prev) => (prev + 1) % filteredCommands.length);
        }
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (filteredCommands.length > 0) {
          setActiveSlashIdx((prev) => (prev - 1 + filteredCommands.length) % filteredCommands.length);
        }
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        if (filteredCommands.length > 0) {
          e.preventDefault();
          const chosen = filteredCommands[clampedSlashIdx];
          if (chosen) applySlashCommand(chosen.type);
        } else {
          setSlashState(null);
        }
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setSlashState(null);
        return;
      }
    }

    // Standard Notion-style Enter: insert next block (Shift+Enter allows newline in paragraph/quote)
    if (e.key === 'Enter' && !e.shiftKey) {
      if (
        block.type === 'heading1' ||
        block.type === 'heading2' ||
        block.type === 'paragraph' ||
        block.type === 'bullet' ||
        block.type === 'quote'
      ) {
        e.preventDefault();
        // Pressing Enter on an empty bullet converts it back to a paragraph
        if (block.type === 'bullet' && block.content.trim() === '') {
          updateBlock(block.id, { type: 'paragraph', content: '' });
          setPendingFocusId(block.id);
          return;
        }
        const nextType: DocBlockType = block.type === 'bullet' ? 'bullet' : 'paragraph';
        insertBlockAfter(block.id, nextType);
        return;
      }
    }

    // Backspace on empty block
    if (e.key === 'Backspace' && block.content === '') {
      if (
        block.type === 'heading1' ||
        block.type === 'heading2' ||
        block.type === 'bullet' ||
        block.type === 'quote' ||
        block.type === 'callout'
      ) {
        e.preventDefault();
        updateBlock(block.id, { type: 'paragraph', content: '' });
        setPendingFocusId(block.id);
        return;
      }
      if (block.type === 'paragraph' && safeBlocks.length > 1) {
        e.preventDefault();
        deleteBlock(block.id);
      }
    }
  };

  const renderSlashMenu = (blockId: string) => {
    if (!slashState || slashState.blockId !== blockId) return null;

    return (
      <div
        role="listbox"
        data-slash-menu="true"
        aria-label={t('Insert block menu')}
        className="absolute left-0 top-full mt-1.5 z-40 w-80 max-w-[calc(100vw-2rem)] bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl shadow-2xl overflow-hidden"
      >
        {slashState.triggerType === 'button' ? (
          <div className="flex items-center gap-2 px-3 py-2 border-b border-light-border dark:border-dark-border bg-light-surface-container/50 dark:bg-dark-surface-container/50">
            <Search className="w-3.5 h-3.5 text-light-on-surface-muted dark:text-dark-on-surface-muted shrink-0" />
            <Input variant="inline"
              ref={slashSearchRef}
              type="text"
              value={slashState.query}
              onChange={(e) => {
                setSlashState((prev) => (prev ? { ...prev, query: e.target.value } : null));
                setActiveSlashIdx(0);
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  if (filteredCommands.length > 0) {
                    setActiveSlashIdx((p) => (p + 1) % filteredCommands.length);
                  }
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  if (filteredCommands.length > 0) {
                    setActiveSlashIdx((p) => (p - 1 + filteredCommands.length) % filteredCommands.length);
                  }
                } else if (e.key === 'Enter') {
                  e.preventDefault();
                  const chosen = filteredCommands[clampedSlashIdx];
                  if (chosen) applySlashCommand(chosen.type);
                } else if (e.key === 'Escape') {
                  e.preventDefault();
                  setSlashState(null);
                }
              }}
              placeholder={t('Filter blocks (e.g. h1, code, todo)...')}
              className="w-full bg-transparent border-0 font-body text-body-sm text-light-on-surface dark:text-dark-on-surface"
            />
          </div>
        ) : (
          <div className="flex items-center justify-between px-3 py-1.5 border-b border-light-border dark:border-dark-border bg-light-surface-container/50 dark:bg-dark-surface-container/50">
            <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
              {t('Basic blocks')} {slashState.query ? `· "${slashState.query}"` : ''}
            </span>
            <span className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
              ↑↓ · ↵
            </span>
          </div>
        )}

        <div ref={slashMenuListRef} className="p-1.5 max-h-72 overflow-y-auto flex flex-col gap-0.5">
          {filteredCommands.length === 0 ? (
            <div className="px-3 py-4 text-center font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
              {t('No blocks match “{query}”', { query: slashState.query })}
            </div>
          ) : (
            filteredCommands.map((cmd, idx) => {
              const isActive = idx === clampedSlashIdx;
              return (
                <button
                  key={cmd.type}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  data-slash-idx={idx}
                  onMouseEnter={() => setActiveSlashIdx(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    applySlashCommand(cmd.type);
                  }}
                  className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors ${
                    isActive
                      ? 'bg-primary-container/80 text-on-primary-container dark:bg-dark-surface-container dark:text-dark-on-surface ring-1 ring-lavender/50'
                      : 'hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface'
                  }`}
                >
                  <span
                    className={`w-8 h-8 rounded-lg inline-flex items-center justify-center shrink-0 font-headline text-title-sm ${cmd.badgeTone}`}
                  >
                    {cmd.badge ? (
                      cmd.badge
                    ) : cmd.icon === 'bullet' ? (
                      <List className="w-4 h-4" />
                    ) : cmd.icon === 'checklist' ? (
                      <CheckSquare className="w-4 h-4" />
                    ) : cmd.icon === 'callout' ? (
                      <Lightbulb className="w-4 h-4" />
                    ) : cmd.icon === 'quote' ? (
                      <Quote className="w-4 h-4" />
                    ) : cmd.icon === 'code' ? (
                      <Code2 className="w-4 h-4" />
                    ) : cmd.icon === 'divider' ? (
                      <Minus className="w-4 h-4" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <span className="font-label text-label-md block truncate">{t(cmd.label)}</span>
                    <span className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted block truncate">
                      {t(cmd.description)}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    );
  };

  const renderBlockGutter = (block: DocBlock, idx: number) => (
    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0 pt-1">
      <button
        type="button"
        onClick={() => {
          setSlashState({
            blockId: block.id,
            query: '',
            triggerType: 'button',
            slashStartIndex: 0,
            slashEndIndex: 0,
          });
          setActiveSlashIdx(0);
        }}
        title={t('Insert block below')}
        aria-label={t('Insert block below')}
        className="w-6 h-6 rounded hover:bg-light-surface-container dark:hover:bg-dark-surface-container inline-flex items-center justify-center text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-primary dark:hover:text-dark-primary"
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
      {idx > 0 && (
        <button
          type="button"
          onClick={() => moveBlock(block.id, -1)}
          title={t('Move block up')}
          aria-label={t('Move block up')}
          className="hidden sm:inline-flex w-6 h-6 rounded hover:bg-light-surface-container dark:hover:bg-dark-surface-container items-center justify-center text-light-on-surface-muted dark:text-dark-on-surface-muted"
        >
          <ArrowUp className="w-3 h-3" />
        </button>
      )}
      {idx < safeBlocks.length - 1 && (
        <button
          type="button"
          onClick={() => moveBlock(block.id, 1)}
          title={t('Move block down')}
          aria-label={t('Move block down')}
          className="hidden sm:inline-flex w-6 h-6 rounded hover:bg-light-surface-container dark:hover:bg-dark-surface-container items-center justify-center text-light-on-surface-muted dark:text-dark-on-surface-muted"
        >
          <ArrowDown className="w-3 h-3" />
        </button>
      )}
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      {/* Notion / BlockNote Quick Block Toolbar */}
      {showToolbar && (
        <div
          className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-sm self-start"
          role="toolbar"
          aria-label={t('Block formatting')}
        >
          <button
            type="button"
            onClick={() => insertBlockAfter(safeBlocks[safeBlocks.length - 1]?.id || null, 'heading1')}
            className="px-2.5 py-1.5 rounded-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container font-label text-label-md"
            title={t('Heading 1')}
          >
            H1
          </button>
          <button
            type="button"
            onClick={() => insertBlockAfter(safeBlocks[safeBlocks.length - 1]?.id || null, 'heading2')}
            className="px-2.5 py-1.5 rounded-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container font-label text-label-md"
            title={t('Heading 2')}
          >
            H2
          </button>
          <button
            type="button"
            onClick={() => insertBlockAfter(safeBlocks[safeBlocks.length - 1]?.id || null, 'bullet')}
            className="w-8 h-8 rounded-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container inline-flex items-center justify-center text-light-on-surface-muted dark:text-dark-on-surface-muted"
            aria-label={t('Bulleted list')}
            title={t('Bulleted list')}
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => insertBlockAfter(safeBlocks[safeBlocks.length - 1]?.id || null, 'checklist')}
            className="w-8 h-8 rounded-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container inline-flex items-center justify-center text-light-on-surface-muted dark:text-dark-on-surface-muted"
            aria-label={t('To-do list')}
            title={t('To-do list')}
          >
            <CheckSquare className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => insertBlockAfter(safeBlocks[safeBlocks.length - 1]?.id || null, 'callout')}
            className="w-8 h-8 rounded-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container inline-flex items-center justify-center text-light-on-surface-muted dark:text-dark-on-surface-muted"
            aria-label={t('Callout')}
            title={t('Callout')}
          >
            <Lightbulb className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => insertBlockAfter(safeBlocks[safeBlocks.length - 1]?.id || null, 'quote')}
            className="w-8 h-8 rounded-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container inline-flex items-center justify-center text-light-on-surface-muted dark:text-dark-on-surface-muted"
            aria-label={t('Quote')}
            title={t('Quote')}
          >
            <Quote className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => insertBlockAfter(safeBlocks[safeBlocks.length - 1]?.id || null, 'code')}
            className="w-8 h-8 rounded-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container inline-flex items-center justify-center font-mono text-mono-md text-light-on-surface-muted dark:text-dark-on-surface-muted"
            aria-label={t('Code block')}
            title={t('Code block')}
          >
            &lt;/&gt;
          </button>
          <span className="w-px h-5 bg-light-border dark:bg-dark-border mx-1" />
          <button
            type="button"
            onClick={() => {
              const last = safeBlocks[safeBlocks.length - 1];
              setSlashState((prev) =>
                prev
                  ? null
                  : {
                      blockId: last.id,
                      query: '',
                      triggerType: 'button',
                      slashStartIndex: 0,
                      slashEndIndex: 0,
                    }
              );
              setActiveSlashIdx(0);
            }}
            className="px-2.5 py-1 rounded-lg bg-primary-container text-on-primary-container font-mono text-mono-sm"
          >
            / {t('Insert block')}
          </button>
        </div>
      )}

      {/* Editable Blocks Canvas */}
      <div className={`flex flex-col ${compact ? 'gap-2.5' : 'gap-3.5'}`}>
        {safeBlocks.map((block, idx) => {
          if (block.type === 'heading1' || block.type === 'heading2') {
            return (
              <section
                id={`heading-${block.id}`}
                key={block.id}
                className="group relative flex items-start gap-1.5"
              >
                {renderBlockGutter(block, idx)}
                <div className="relative flex-1 min-w-0">
                  <Textarea variant="inline"
                    ref={(el) => {
                      inputRefs.current[block.id] = el;
                    }}
                    rows={rowsFor(block.content, 50)}
                    value={block.content}
                    placeholder={block.type === 'heading1' ? t('Heading 1') : t('Heading 2')}
                    onChange={(e) => handleTextChange(block, e.target.value, e.target.selectionStart)}
                    onKeyDown={(e) => handleBlockKeyDown(e, block)}
                    className={`w-full resize-none field-sizing-content bg-transparent border-0 focus-visible:outline-none text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-muted/45 dark:placeholder:text-dark-on-surface-muted/45 ${
                      block.type === 'heading1' ? 'font-display text-headline-lg' : 'font-headline text-headline-md'
                    }`}
                  />
                  {renderSlashMenu(block.id)}
                </div>
                <button
                  type="button"
                  onClick={() => deleteBlock(block.id)}
                  aria-label={t('Delete block')}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded text-light-on-surface-muted hover:text-coral transition-opacity mt-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </section>
            );
          }

          if (block.type === 'paragraph') {
            return (
              <div key={block.id} className="group relative flex items-start gap-1.5">
                {renderBlockGutter(block, idx)}
                <div className="relative flex-1 min-w-0">
                  <Textarea variant="inline"
                    ref={(el) => {
                      inputRefs.current[block.id] = el;
                    }}
                    rows={rowsFor(block.content, 76)}
                    value={block.content}
                    placeholder={t("Type '/' for commands, or start writing...")}
                    onChange={(e) => handleTextChange(block, e.target.value, e.target.selectionStart)}
                    onKeyDown={(e) => handleBlockKeyDown(e, block)}
                    className="w-full resize-none field-sizing-content bg-transparent border-0 focus-visible:outline-none font-body text-body-lg leading-relaxed text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-muted/50 dark:placeholder:text-dark-on-surface-muted/50"
                  />
                  {renderSlashMenu(block.id)}
                </div>
                <button
                  type="button"
                  onClick={() => deleteBlock(block.id)}
                  aria-label={t('Delete block')}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded text-light-on-surface-muted hover:text-coral transition-opacity mt-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          }

          if (block.type === 'bullet') {
            return (
              <div key={block.id} className="group relative flex items-start gap-1.5">
                {renderBlockGutter(block, idx)}
                <div className="relative flex-1 min-w-0 flex items-start gap-2.5 pl-1">
                  <span className="mt-2.5 w-1.5 h-1.5 rounded-full bg-light-primary dark:bg-dark-primary shrink-0" />
                  <div className="relative flex-1 min-w-0">
                    <Textarea variant="inline"
                      ref={(el) => {
                        inputRefs.current[block.id] = el;
                      }}
                      rows={rowsFor(block.content, 72)}
                      value={block.content}
                      placeholder={t("List item (press Enter for next, '/' for blocks)")}
                      onChange={(e) => handleTextChange(block, e.target.value, e.target.selectionStart)}
                      onKeyDown={(e) => handleBlockKeyDown(e, block)}
                      className="w-full resize-none field-sizing-content bg-transparent border-0 focus-visible:outline-none font-body text-body-lg text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-muted/50 dark:placeholder:text-dark-on-surface-muted/50 py-0.5"
                    />
                    {renderSlashMenu(block.id)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteBlock(block.id)}
                  aria-label={t('Delete bullet')}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded text-light-on-surface-muted hover:text-coral transition-opacity mt-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          }

          if (block.type === 'quote') {
            return (
              <div key={block.id} className="group relative flex items-start gap-1.5">
                {renderBlockGutter(block, idx)}
                <div className="relative flex-1 min-w-0 border-l-4 border-light-primary dark:border-dark-primary pl-4 py-1">
                  <Textarea variant="inline"
                    ref={(el) => {
                      inputRefs.current[block.id] = el;
                    }}
                    rows={rowsFor(block.content, 68)}
                    value={block.content}
                    placeholder={t('Empty quote...')}
                    onChange={(e) => handleTextChange(block, e.target.value, e.target.selectionStart)}
                    onKeyDown={(e) => handleBlockKeyDown(e, block)}
                    className="w-full resize-none field-sizing-content bg-transparent border-0 focus-visible:outline-none font-body text-body-lg italic text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-muted/50"
                  />
                  {renderSlashMenu(block.id)}
                </div>
                <button
                  type="button"
                  onClick={() => deleteBlock(block.id)}
                  aria-label={t('Delete quote')}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded text-light-on-surface-muted hover:text-coral transition-opacity mt-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          }

          if (block.type === 'callout') {
            return (
              <div key={block.id} className="group relative flex items-start gap-1.5">
                {renderBlockGutter(block, idx)}
                <div className="relative flex-1 min-w-0 p-4 rounded-xl bg-sky-container/70 dark:bg-dark-surface-container border border-sky/40 flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-on-sky-container dark:text-sky mt-0.5 shrink-0" />
                  <div className="flex flex-col gap-1 flex-1 min-w-0">
                    <Input variant="inline"
                      type="text"
                      value={block.calloutTitle ?? 'Note'}
                      onChange={(e) => updateBlock(block.id, { calloutTitle: e.target.value })}
                      placeholder={t('Callout title')}
                      className="bg-transparent border-0 focus-visible:outline-none font-label text-label-md text-on-sky-container dark:text-sky"
                    />
                    <Textarea variant="inline"
                      ref={(el) => {
                        inputRefs.current[block.id] = el;
                      }}
                      rows={Math.max(2, rowsFor(block.content, 68))}
                      value={block.content}
                      placeholder={t('Write a callout note...')}
                      onChange={(e) => updateBlock(block.id, { content: e.target.value })}
                      className="w-full min-h-[2lh] resize-none field-sizing-content bg-transparent border-0 focus-visible:outline-none font-body text-body-md text-on-sky-container dark:text-dark-on-surface placeholder:text-on-sky-container/50 dark:placeholder:text-dark-on-surface-muted/50"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteBlock(block.id)}
                    aria-label={t('Delete callout')}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded text-on-sky-container/60 hover:text-coral transition-opacity"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  {renderSlashMenu(block.id)}
                </div>
              </div>
            );
          }

          if (block.type === 'checklist') {
            const items = block.checklistItems || [];
            return (
              <div key={block.id} className="group relative flex items-start gap-1.5">
                {renderBlockGutter(block, idx)}
                <div className="relative flex-1 min-w-0 bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-2xl p-4 flex flex-col gap-2">
                  {items.map((item, itemIdx) => (
                    <div key={item.id} className="flex items-start gap-2.5">
                      <Checkbox
                        className="mt-0.5"
                        checked={item.checked}
                        onCheckedChange={() => {
                          const nextItems = items.map((it) =>
                            it.id === item.id ? { ...it, checked: !it.checked } : it
                          );
                          updateBlock(block.id, { checklistItems: nextItems });
                        }}
                        aria-label={item.text || t('To-do item')}
                      />
                      <Textarea variant="inline"
                        ref={(el) => {
                          checklistInputRefs.current[item.id] = el;
                        }}
                        rows={rowsFor(item.text, 68)}
                        value={item.text}
                        placeholder={t('To-do item')}
                        onChange={(e) => {
                          const nextItems = items.map((it) =>
                            it.id === item.id ? { ...it, text: e.target.value } : it
                          );
                          updateBlock(block.id, { checklistItems: nextItems });
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            const nextId = `chk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
                            const nextItems = [...items];
                            nextItems.splice(itemIdx + 1, 0, { id: nextId, text: '', checked: false });
                            updateBlock(block.id, { checklistItems: nextItems });
                            setPendingFocusId(nextId);
                          } else if (e.key === 'Backspace' && item.text === '' && items.length > 1) {
                            e.preventDefault();
                            const prevItem = items[Math.max(0, itemIdx - 1)];
                            const nextItems = items.filter((it) => it.id !== item.id);
                            updateBlock(block.id, { checklistItems: nextItems });
                            if (prevItem) setPendingFocusId(prevItem.id);
                          }
                        }}
                        className={`flex-1 resize-none field-sizing-content bg-transparent border-0 focus-visible:outline-none font-body text-body-md ${
                          item.checked
                            ? 'text-light-on-surface-muted dark:text-dark-on-surface-muted line-through'
                            : 'text-light-on-surface dark:text-dark-on-surface'
                        } placeholder:text-light-on-surface-muted/50`}
                      />
                    </div>
                  ))}
                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        const nextId = `chk-${Date.now()}`;
                        updateBlock(block.id, {
                          checklistItems: [...items, { id: nextId, text: '', checked: false }],
                        });
                        setPendingFocusId(nextId);
                      }}
                      className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-primary dark:hover:text-dark-primary"
                    >
                      + {t('Add to-do item')}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteBlock(block.id)}
                      aria-label={t('Delete checklist')}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded text-light-on-surface-muted hover:text-coral transition-opacity"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  {renderSlashMenu(block.id)}
                </div>
              </div>
            );
          }

          if (block.type === 'code') {
            return (
              <div key={block.id} className="group relative flex items-start gap-1.5">
                {renderBlockGutter(block, idx)}
                <div className="relative flex-1 min-w-0 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <StyledSelect
                      ariaLabel={t('Code language')}
                      size="xs"
                      value={block.language || 'typescript'}
                      onValueChange={(val) => updateBlock(block.id, { language: val })}
                      className="min-w-[115px]"
                      options={[
                        { value: 'typescript', label: 'typescript' },
                        { value: 'javascript', label: 'javascript' },
                        { value: 'bash', label: 'bash' },
                        { value: 'sql', label: 'sql' },
                        { value: 'yaml', label: 'yaml' },
                        { value: 'json', label: 'json' },
                      ]}
                    />
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (typeof navigator !== 'undefined' && navigator.clipboard) {
                            navigator.clipboard.writeText(block.content).catch(() => {});
                          }
                          showToast?.(t('Copied code snippet'));
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>{t('Copy')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteBlock(block.id)}
                        aria-label={t('Delete code block')}
                        className="opacity-0 group-hover:opacity-100 p-1 rounded text-light-on-surface-muted hover:text-coral transition-opacity"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <Textarea variant="inline"
                    ref={(el) => {
                      inputRefs.current[block.id] = el;
                    }}
                    data-code-editor="true"
                    rows={Math.max(4, block.content.split('\n').length)}
                    value={block.content}
                    placeholder={t('// Write or paste code snippet...')}
                    onChange={(e) => updateBlock(block.id, { content: e.target.value })}
                    className="w-full min-h-[calc(4lh+2rem)] field-sizing-content p-4 rounded-xl bg-dark-surface text-dark-on-surface border border-dark-border font-mono text-mono-md leading-relaxed focus-visible:outline-none focus:border-lavender placeholder:text-dark-on-surface-muted/50"
                  />
                  {renderSlashMenu(block.id)}
                </div>
              </div>
            );
          }

          if (block.type === 'divider') {
            return (
              <div key={block.id} className="group relative flex items-center gap-1.5 py-2">
                {renderBlockGutter(block, idx)}
                <div className="relative flex-1">
                  <hr className="border-light-border dark:border-dark-border" />
                  {renderSlashMenu(block.id)}
                </div>
                <button
                  type="button"
                  onClick={() => deleteBlock(block.id)}
                  aria-label={t('Delete divider')}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded text-light-on-surface-muted hover:text-coral transition-opacity"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          }

          if (block.type === 'task-embed') {
            const linked = tasks.find((task) => task.key === block.embeddedTaskKey);
            if (!linked) {
              return (
                <div key={block.id} className="group relative flex items-start gap-1.5">
                  {renderBlockGutter(block, idx)}
                  <div className="relative flex-1 min-w-0 p-4 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border flex items-center justify-between gap-3">
                    <span className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      {tasks.length === 0
                        ? t('No tasks in this workspace to link yet')
                        : block.embeddedTaskKey
                        ? t("{key} isn't in this workspace", { key: block.embeddedTaskKey })
                        : t('Choose a task to link')}
                    </span>
                    {tasks.length > 0 && (
                      <StyledSelect
                        ariaLabel={t('Choose linked task')}
                        size="xs"
                        value=""
                        placeholder={t('Choose task')}
                        onValueChange={(val) => updateBlock(block.id, { embeddedTaskKey: val })}
                        className="min-w-[100px] ml-auto bg-light-surface-container dark:bg-dark-surface-container"
                        options={tasks.map((task) => ({ value: task.key, label: task.key }))}
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => deleteBlock(block.id)}
                      aria-label={t('Delete task embed')}
                      className="p-1 rounded text-light-on-surface-muted hover:text-coral"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    {renderSlashMenu(block.id)}
                  </div>
                </div>
              );
            }
            return (
              <div key={block.id} className="group relative flex items-start gap-1.5">
                {renderBlockGutter(block, idx)}
                <div className="relative flex-1 min-w-0 p-4 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border hover:border-lavender flex flex-wrap items-center justify-between gap-3 transition-colors">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <CheckCircle2 className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0" />
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => onOpenTaskDrawer?.(linked.key)}
                        className="text-left font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary block truncate w-full"
                      >
                        {linked.title}
                      </button>
                      <span className="font-mono text-mono-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                        {linked.key} · {t(STATUS_LABELS[linked.status])} · {dueLabel(linked.dueDate)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <StyledSelect
                      ariaLabel={t('Choose linked task')}
                      size="xs"
                      value={linked.key}
                      onValueChange={(val) => updateBlock(block.id, { embeddedTaskKey: val })}
                      className="min-w-[100px] bg-light-surface-container dark:bg-dark-surface-container"
                      options={tasks.map((task) => ({ value: task.key, label: task.key }))}
                    />
                    {onNavigateTaskPage && (
                      <button
                        type="button"
                        onClick={() => onNavigateTaskPage(linked.key)}
                        title={t('Open as page')}
                        aria-label={t('Open {key} as page', { key: linked.key })}
                        className="p-1.5 rounded-lg bg-primary-container/70 text-on-primary-container hover:bg-primary-container transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteBlock(block.id)}
                      aria-label={t('Delete task embed')}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded text-light-on-surface-muted hover:text-coral transition-opacity"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  {renderSlashMenu(block.id)}
                </div>
              </div>
            );
          }

          return null;
        })}
      </div>

      {/* Notion-style Clickable Trailing Area to Append a New Empty Block */}
      <button
        type="button"
        onClick={() => insertBlockAfter(safeBlocks[safeBlocks.length - 1]?.id || null, 'paragraph')}
        className="text-left py-3 px-8 rounded-lg text-light-on-surface-muted/60 dark:text-dark-on-surface-muted/60 hover:text-light-on-surface-muted dark:hover:text-dark-on-surface-muted hover:bg-light-surface-container/40 dark:hover:bg-dark-surface-container/40 font-body text-body-sm transition-colors"
      >
        +{' '}
        {t.rich('Click to add a block, or type {slash} inside any line', {
          slash: <span className="font-mono text-mono-sm">/</span>,
        })}
      </button>
    </div>
  );
}
