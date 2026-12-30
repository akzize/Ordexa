import type { ApiSchema } from '@/lib/api';
import { toBlocks } from '@/lib/blocks';
import type { DocPage, DocPatch } from '@/types/ordexa';

export type ApiDoc = ApiSchema<'DocResource'>;

export function docsUrl(workspaceId: string): string {
  return `/api/workspaces/${workspaceId}/docs`;
}

export function docUrl(doc: Pick<DocPage, 'id' | 'workspaceId'>): string {
  return `${docsUrl(doc.workspaceId)}/${doc.id}`;
}

function toId(id: number | null): string | null {
  return id === null ? null : String(id);
}

export function toDoc(doc: ApiDoc): DocPage {
  return {
    id: String(doc.id),
    workspaceId: String(doc.workspace_id),
    kind: doc.kind,
    title: doc.title,
    badgeText: doc.badge ?? '',
    linkedInfo: doc.linked_info ?? '',
    authorId: toId(doc.created_by),
    updatedById: toId(doc.updated_by),
    updatedAt: doc.updated_at,
    version: doc.version,
    // Missing from lists. Null when nobody has written on the page yet. The API describes the blocks only as a list.
    blocks: doc.content === undefined ? null : toBlocks(doc.content ?? []),
  };
}

export function toApiDocPatch(patch: DocPatch) {
  return {
    ...('title' in patch && { title: patch.title }),
    ...('badgeText' in patch && { badge: patch.badgeText }),
    ...('linkedInfo' in patch && { linked_info: patch.linkedInfo }),
    ...('blocks' in patch && { content: patch.blocks }),
  };
}

/** The doc as it is shown: the saved one with the changes not saved yet. */
export function applyDocPatch(doc: DocPage, patch: DocPatch): DocPage {
  // Blocks typed before the page was loaded again would hide the saved ones.
  if (doc.blocks === null) {
    const { blocks: _hidden, ...rest } = patch;
    return { ...doc, ...rest };
  }
  return { ...doc, ...patch };
}

export function isJournal(doc: Pick<DocPage, 'kind'>): boolean {
  return doc.kind === 'journal';
}
