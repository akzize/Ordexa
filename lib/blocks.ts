import type { DocBlock } from '@/types/ordexa';

/** A block as the first editor saved it. Its text is plain, and it has no `props`. */
interface OldBlock {
  id: string;
  type: string;
  content?: string;
  calloutTitle?: string;
  language?: string;
  embeddedTaskKey?: string;
  checklistItems?: { id: string; text: string; checked: boolean }[];
}

const text = (value: string, styles: Record<string, boolean> = {}) => ({ type: 'text', text: value, styles });
const texts = (value: string) => (value ? [text(value)] : []);

function upgradeBlock(old: OldBlock): DocBlock[] {
  const { id, content = '' } = old;
  const block = (type: DocBlock['type'], props: Record<string, unknown> = {}, inline: unknown = texts(content)): DocBlock[] => [
    { id, type, props, content: inline, children: [] },
  ];
  switch (old.type) {
    case 'heading1':
      return block('heading', { level: 1 });
    case 'heading2':
      return block('heading', { level: 2 });
    case 'bullet':
      return block('bulletListItem');
    case 'quote':
      return block('quote');
    case 'code':
      return block('codeBlock', { language: old.language ?? 'text' });
    case 'callout':
      return block('callout', {}, [
        ...(old.calloutTitle ? [text(content ? `${old.calloutTitle}\n` : old.calloutTitle, { bold: true })] : []),
        ...texts(content),
      ]);
    case 'checklist':
      return (old.checklistItems ?? []).map((item) => ({
        id: item.id,
        type: 'checkListItem',
        props: { checked: item.checked },
        content: texts(item.text),
        children: [],
      }));
    case 'divider':
      return [{ id, type: 'divider', props: {}, children: [] }];
    case 'task-embed':
      return [{ id, type: 'taskEmbed', props: { taskKey: old.embeddedTaskKey ?? '' }, children: [] }];
    default:
      return block('paragraph');
  }
}

/** The blocks from the API, in the format of the editor. Pages saved by the first editor are converted. */
export function toBlocks(content: unknown[]): DocBlock[] {
  return (content as (DocBlock | OldBlock)[]).flatMap((block) =>
    'props' in block || typeof block.content === 'object' ? [block as DocBlock] : upgradeBlock(block as OldBlock)
  );
}

/** The text in a block's content, without the formatting: a string, a list of texts and links, or a table. */
function contentText(content: unknown): string {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) return content.map(contentText).join('');
  if (typeof content !== 'object' || content === null) return '';
  const { text: own, content: inner, rows } = content as {
    text?: string;
    content?: unknown;
    rows?: { cells: unknown[] }[];
  };
  if (rows) return rows.map((row) => row.cells.map(contentText).join(' ')).join(' ');
  return own ?? contentText(inner);
}

export function blockText(block: DocBlock): string {
  return contentText(block.content);
}

/** Every block, with the nested ones after the block they are in. */
export function allBlocks(blocks: DocBlock[]): DocBlock[] {
  return blocks.flatMap((block) => [block, ...allBlocks(block.children ?? [])]);
}

/** The headings for the outline next to a page. */
export function headings(blocks: DocBlock[]): { id: string; text: string }[] {
  return allBlocks(blocks)
    .filter((block) => block.type === 'heading')
    .map((block) => ({ id: block.id, text: blockText(block).trim() }))
    .filter((heading) => heading.text !== '');
}

/**
 * Whether two values are the same after a trip to the API, which can change the order of the keys, turns an empty
 * object into an empty list, and leaves out what is undefined.
 */
export function isSameContent(a: unknown, b: unknown): boolean {
  if ((a ?? null) === (b ?? null)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  return [...new Set([...Object.keys(left), ...Object.keys(right)])].every((key) => isSameContent(left[key], right[key]));
}

/** The addresses that the API accepts in links and images. An address without a scheme is one too. */
export function isAllowedAddress(address: string): boolean {
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(address.replace(/[\u0000-\u0020]+/g, ''))?.[1];
  return scheme === undefined || ['http', 'https', 'mailto', 'tel'].includes(scheme.toLowerCase());
}
