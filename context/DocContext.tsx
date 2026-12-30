'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useOrdexa } from '@/context/OrdexaContext';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { api, ApiError, errorMessage, isGone, type ApiAnswer } from '@/lib/api';
import { applyDocPatch, docsUrl, docUrl, toApiDocPatch, toDoc, type ApiDoc } from '@/lib/docs';
import { getT } from '@/lib/i18n';
import type { DocBlock, DocKind, DocPage, DocPatch } from '@/types/ordexa';

const SAVE_DELAY = 800;
const RETRY_DELAY = 10_000;

/** Changes that the API has not confirmed yet, shown on top of the saved doc. */
interface Draft {
  patch: DocPatch;
  /** Why the changes could not be saved, or null when nothing went wrong so far. */
  problem: string | null;
  /** Someone else saved the page after the version these changes were made from. Nothing is sent until the person chooses. */
  conflict: boolean;
}

export type DocSaveStatus =
  | { state: 'saved' | 'saving' }
  | { state: 'failed'; problem: string }
  /** `byId` is who saved the page in between, or null when unknown. */
  | { state: 'conflict'; byId: string | null };

interface DocContextValue {
  /** The docs and journal entries of the active workspace, most recently changed first when loaded. */
  docs: DocPage[];
  listStatus: 'loading' | 'ready' | 'failed';
  reloadList: () => void;
  activeDoc: DocPage | null;
  setActiveDocId: (id: string) => void;
  /** Load a doc with its blocks. Throws an ApiError. */
  loadDoc: (id: string) => Promise<void>;
  /** Creates the page on the server and opens it. Shows a toast and returns null when that fails. */
  createDocPage: (title?: string, kind?: DocKind) => Promise<DocPage | null>;
  /** Shows the change at once and saves it after a pause in typing. */
  updateDoc: (id: string, patch: DocPatch) => void;
  saveStatus: (id: string) => DocSaveStatus;
  retrySave: (id: string) => void;
  /** After a conflict: send these changes over the other person's, or drop them. */
  resolveConflict: (id: string, keep: 'mine' | 'theirs') => void;
  /** Only for the author and workspace owners. Throws an ApiError. */
  deleteDoc: (id: string) => Promise<void>;
}

const DocContext = createContext<DocContextValue | null>(null);

function isSignedOut(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

function isConflict(error: unknown): boolean {
  return error instanceof ApiError && error.status === 409;
}

/** The server may accept the same request later. */
function isTemporary(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 0 || error.status === 429 || error.status >= 500);
}

function isEmpty(patch: DocPatch): boolean {
  return Object.keys(patch).length === 0;
}

/** Drop the fields that still have the value that was sent. Newer changes stay. */
function without(patch: DocPatch, sent: DocPatch): DocPatch {
  return Object.fromEntries(
    Object.entries(patch).filter(([field, value]) => !(field in sent) || sent[field as keyof DocPatch] !== value)
  );
}

function firstBlocks(kind: DocKind): DocBlock[] {
  const t = getT();
  const now = Date.now();
  return [
    {
      id: `blk-${now}-1`,
      type: 'heading',
      props: { level: 2 },
      content: [
        {
          type: 'text',
          text: kind === 'journal' ? t('Today’s Engineering Notes') : t('1. Context & Problem Statement'),
          styles: {},
        },
      ],
      children: [],
    },
    { id: `blk-${now}-2`, type: 'paragraph', props: {}, content: [], children: [] },
  ];
}

export function DocProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { activeWorkspace, projects } = useWorkspaces();
  const { showToast } = useOrdexa();
  const userId = user ? String(user.id) : '';
  const workspaceId = activeWorkspace?.id ?? '';
  const listKey = userId && workspaceId ? `${userId} ${workspaceId}` : '';

  // The docs as the API has them, for the person and workspace in `key`.
  const [saved, setSaved] = useState<{ key: string; status: DocContextValue['listStatus']; docs: DocPage[] }>({
    key: '',
    status: 'loading',
    docs: [],
  });
  const savedRef = useRef(saved);
  const listKeyRef = useRef(listKey);
  const [activeId, setActiveId] = useState('');
  const [attempt, setAttempt] = useState(0);

  // Drafts are kept by person and doc, so they outlive a workspace switch and an ended session,
  // and never reach someone else. The ref is what the requests read; the state is for display.
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const draftsRef = useRef(drafts);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const queues = useRef(new Map<string, Promise<unknown>>());

  useEffect(() => {
    listKeyRef.current = listKey;
  }, [listKey]);

  const draftId = useCallback((id: string) => `${userId} ${id}`, [userId]);

  const changeSaved = useCallback((change: (docs: DocPage[]) => DocPage[]) => {
    savedRef.current = { ...savedRef.current, docs: change(savedRef.current.docs) };
    setSaved(savedRef.current);
  }, []);

  const changeDraft = useCallback((id: string, change: (draft: Draft) => Draft) => {
    const { [id]: draft = { patch: {}, problem: null, conflict: false }, ...others } = draftsRef.current;
    const next = change(draft);
    draftsRef.current = isEmpty(next.patch) ? others : { ...others, [id]: next };
    setDrafts(draftsRef.current);
  }, []);

  const replaceDoc = useCallback(
    (doc: DocPage) => changeSaved((docs) => docs.map((item) => (item.id === doc.id ? doc : item))),
    [changeSaved]
  );

  const forgetDoc = useCallback(
    (id: string) => {
      const draft = draftId(id);
      clearTimeout(timers.current.get(draft));
      timers.current.delete(draft);
      changeDraft(draft, (current) => ({ ...current, patch: {} }));
      changeSaved((docs) => docs.filter((doc) => doc.id !== id));
    },
    [draftId, changeDraft, changeSaved]
  );

  /** One request at a time per doc, so that an older answer never replaces a newer one. */
  const enqueue = useCallback(<T,>(id: string, request: () => Promise<T>): Promise<T> => {
    const result = (queues.current.get(id) ?? Promise.resolve()).then(request);
    queues.current.set(
      id,
      result.catch(() => {})
    );
    return result;
  }, []);

  useEffect(() => {
    if (!listKey) return;
    let cancelled = false;
    // A new list starts from loading, unless only a retry was asked for.
    savedRef.current = { key: listKey, status: 'loading', docs: savedRef.current.key === listKey ? savedRef.current.docs : [] };
    setSaved(savedRef.current);
    api<ApiAnswer<'/workspaces/{workspace}/docs', 'get'>>('GET', docsUrl(workspaceId)).then(
      ({ data }) => {
        if (cancelled) return;
        savedRef.current = { key: listKey, status: 'ready', docs: data.map(toDoc) };
        setSaved(savedRef.current);
      },
      () => {
        if (cancelled) return;
        savedRef.current = { ...savedRef.current, status: 'failed' };
        setSaved(savedRef.current);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [listKey, workspaceId, attempt]);

  const save = useCallback(
    (id: string) => {
      const draft = draftId(id);
      clearTimeout(timers.current.get(draft));
      timers.current.delete(draft);

      return enqueue(id, async () => {
        const current = draftsRef.current[draft];
        const doc = savedRef.current.docs.find((item) => item.id === id);
        if (!current || current.conflict || isEmpty(current.patch) || !doc) return;

        const sent = current.patch;
        try {
          const { data } = await api<{ data: ApiDoc }>('PATCH', docUrl(doc), {
            version: doc.version,
            ...toApiDocPatch(sent),
          });
          replaceDoc(toDoc(data));
          changeDraft(draft, (latest) => ({ ...latest, patch: without(latest.patch, sent), problem: null }));
        } catch (error) {
          if (isSignedOut(error)) return;
          if (isConflict(error)) {
            changeDraft(draft, (latest) => ({ ...latest, conflict: true, problem: null }));
            // Theirs, so the warning can say who it was, and keeping mine is sent from the latest version.
            try {
              const { data: latest } = await api<{ data: ApiDoc }>('GET', docUrl(doc));
              replaceDoc(toDoc(latest));
            } catch {
              // Keeping mine then gets a conflict again, and taking theirs loads the page.
            }
            return;
          }
          if (isGone(error)) {
            forgetDoc(id);
            showToast(getT()('Someone deleted this page.'));
            return;
          }
          const problem = errorMessage(error);
          if (!current.problem) showToast(getT()("Your text isn't saved yet. {reason}", { reason: problem }));
          changeDraft(draft, (latest) => ({ ...latest, problem }));
          if (isTemporary(error) && !timers.current.has(draft)) {
            timers.current.set(
              draft,
              setTimeout(() => saveRef.current(id), RETRY_DELAY)
            );
          }
        }
      });
    },
    [draftId, enqueue, replaceDoc, changeDraft, forgetDoc, showToast]
  );

  // Timers outlive a render, so they always call the latest version.
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  }, [save]);

  const saveAll = useCallback(() => {
    const mine = draftId('');
    for (const id of Object.keys(draftsRef.current)) {
      if (id.startsWith(mine)) void saveRef.current(id.slice(mine.length));
    }
  }, [draftId]);

  // After signing in again, or coming back to a workspace, send what could not be saved before.
  useEffect(() => {
    if (saved.status === 'ready') saveAll();
  }, [saved.status, saved.key, saveAll]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') saveAll();
    };
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      const mine = draftId('');
      if (Object.keys(draftsRef.current).some((id) => id.startsWith(mine))) event.preventDefault();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [draftId, saveAll]);

  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach((timer) => clearTimeout(timer));
      pending.clear();
    };
  }, []);

  // Only the list that belongs to the person and workspace on screen.
  const savedDocs = useMemo(() => (saved.key === listKey ? saved.docs : []), [saved, listKey]);

  const docs = useMemo(
    () =>
      savedDocs.map((doc) => {
        const draft = drafts[draftId(doc.id)];
        return draft ? applyDocPatch(doc, draft.patch) : doc;
      }),
    [savedDocs, drafts, draftId]
  );

  const activeDoc = useMemo(() => docs.find((doc) => doc.id === activeId) ?? docs[0] ?? null, [docs, activeId]);

  const loadDoc = useCallback<DocContextValue['loadDoc']>(
    (id) => {
      const doc = savedRef.current.docs.find((item) => item.id === id);
      if (!doc) return Promise.resolve();
      return enqueue(id, async () => {
        try {
          const { data } = await api<{ data: ApiDoc }>('GET', docUrl(doc));
          replaceDoc(toDoc(data));
        } catch (error) {
          if (isGone(error)) forgetDoc(id);
          throw error;
        }
      });
    },
    [enqueue, replaceDoc, forgetDoc]
  );

  const createDocPage = useCallback<DocContextValue['createDocPage']>(
    async (title, kind = 'doc') => {
      const t = getT();
      const today = new Date();
      const journal = kind === 'journal';
      const pageTitle =
        title?.trim() ||
        (journal
          ? t('Dev Journal · {date}', { date: t.date(today, { month: 'short', day: 'numeric' }) })
          : t('Untitled RFC {number}', { number: savedDocs.filter((doc) => doc.kind === 'doc').length + 1 }));
      const key = listKeyRef.current;
      try {
        const { data } = await api<ApiAnswer<'/workspaces/{workspace}/docs', 'post'>>('POST', docsUrl(workspaceId), {
          kind,
          title: pageTitle,
          badge: journal
            ? t('Dev Journal · {date}', { date: t.date(today, { month: 'short', year: 'numeric' }) })
            : t('Draft Note · Live'),
          linked_info: projects[0]?.name ?? null,
          content: firstBlocks(kind),
        });
        const doc = toDoc(data);
        // The person may have opened another workspace in the meantime.
        if (listKeyRef.current === key) {
          changeSaved((docs) => [doc, ...docs]);
          setActiveId(doc.id);
        }
        showToast(t(journal ? 'Created journal entry “{title}”' : 'Created page “{title}”', { title: pageTitle }));
        return doc;
      } catch (error) {
        if (!isSignedOut(error)) showToast(t("Couldn't create the page. {reason}", { reason: errorMessage(error) }));
        return null;
      }
    },
    [savedDocs, workspaceId, projects, changeSaved, showToast]
  );

  const updateDoc = useCallback<DocContextValue['updateDoc']>(
    (id, patch) => {
      const draft = draftId(id);
      changeDraft(draft, (current) => ({ ...current, patch: { ...current.patch, ...patch } }));
      clearTimeout(timers.current.get(draft));
      timers.current.set(
        draft,
        setTimeout(() => saveRef.current(id), SAVE_DELAY)
      );
    },
    [draftId, changeDraft]
  );

  const saveStatus = useCallback<DocContextValue['saveStatus']>(
    (id) => {
      const draft = drafts[draftId(id)];
      if (!draft) return { state: 'saved' };
      if (draft.conflict) {
        return { state: 'conflict', byId: savedDocs.find((doc) => doc.id === id)?.updatedById ?? null };
      }
      return draft.problem ? { state: 'failed', problem: draft.problem } : { state: 'saving' };
    },
    [drafts, draftId, savedDocs]
  );

  const retrySave = useCallback((id: string) => void save(id), [save]);

  const resolveConflict = useCallback<DocContextValue['resolveConflict']>(
    (id, keep) => {
      const draft = draftId(id);
      if (keep === 'theirs') {
        changeDraft(draft, () => ({ patch: {}, problem: null, conflict: false }));
        // Their blocks may not have loaded after the conflict.
        loadDoc(id).catch(() => {});
        return;
      }
      changeDraft(draft, (current) => ({ ...current, conflict: false }));
      void save(id);
    },
    [draftId, changeDraft, loadDoc, save]
  );

  const deleteDoc = useCallback<DocContextValue['deleteDoc']>(
    async (id) => {
      const doc = savedRef.current.docs.find((item) => item.id === id);
      if (!doc) return;
      await enqueue(id, async () => {
        try {
          await api('DELETE', docUrl(doc));
        } catch (error) {
          if (!isGone(error)) throw error;
        }
      });
      forgetDoc(id);
    },
    [enqueue, forgetDoc]
  );

  const reloadList = useCallback(() => setAttempt((count) => count + 1), []);

  const value = useMemo<DocContextValue>(
    () => ({
      docs,
      listStatus: saved.key === listKey ? saved.status : 'loading',
      reloadList,
      activeDoc,
      setActiveDocId: setActiveId,
      loadDoc,
      createDocPage,
      updateDoc,
      saveStatus,
      retrySave,
      resolveConflict,
      deleteDoc,
    }),
    [docs, saved, listKey, reloadList, activeDoc, loadDoc, createDocPage, updateDoc, saveStatus, retrySave, resolveConflict, deleteDoc]
  );

  return <DocContext.Provider value={value}>{children}</DocContext.Provider>;
}

export function useDocs(): DocContextValue {
  const context = useContext(DocContext);
  if (!context) throw new Error('useDocs must be used within a DocProvider');
  return context;
}
