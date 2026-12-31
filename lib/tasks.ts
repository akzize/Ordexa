import { api, type ApiSchema } from '@/lib/api';
import { toBlocks } from '@/lib/blocks';
import { getT, type Message } from '@/lib/i18n';
import type {
  TaskComment,
  TaskDetails,
  TaskItem,
  TaskKind,
  TaskPatch,
  TaskPriority,
  TaskStatus,
  Subtask,
} from '@/types/ordexa';

export type ApiSubtask = ApiSchema<'SubtaskResource'>;

/** `author` is null when the account was deleted. */
export type ApiComment = ApiSchema<'CommentResource'>;

export type ApiTask = ApiSchema<'TaskResource'>;

/** A task as `GET .../tasks/{key}` returns it. The API describes `content` only as a list. */
export type ApiTaskWithDetails = ApiTask & {
  content: unknown[] | null;
  subtasks: ApiSubtask[];
  comments: ApiComment[];
};

export function toSubtask(subtask: ApiSubtask): Subtask {
  return { id: String(subtask.id), title: subtask.title, done: subtask.done };
}

export function toComment(comment: ApiComment): TaskComment {
  return {
    id: String(comment.id),
    author: comment.author && { id: String(comment.author.id), name: comment.author.name },
    text: comment.body,
    createdAt: comment.created_at,
  };
}

export function toTask(task: ApiTask): TaskItem {
  return {
    id: String(task.id),
    key: task.key,
    workspaceId: String(task.workspace_id),
    projectId: String(task.project_id),
    title: task.title,
    description: task.description ?? '',
    status: task.status,
    priority: task.priority,
    kind: task.kind,
    // An API from before tags doesn't send them.
    tags: task.tags ?? [],
    assigneeId: task.assignee_id === null ? null : String(task.assignee_id),
    dueDate: task.due_date,
    details: null,
  };
}

export function toTaskDetails(task: ApiTaskWithDetails): TaskDetails {
  return {
    blocks: task.content && toBlocks(task.content),
    subtasks: task.subtasks.map(toSubtask),
    comments: task.comments.map(toComment),
    // An API from before pull requests doesn't send them.
    pullRequests: (task.pull_requests ?? []).map((pullRequest) => ({ ...pullRequest, id: String(pullRequest.id) })),
  };
}

/** Fields that are undefined are left out of the request, so the API doesn't touch them. */
export function toApiPatch({ blocks, assigneeId, projectId, dueDate, ...fields }: TaskPatch) {
  return {
    ...fields,
    content: blocks,
    assignee_id: assigneeId ? Number(assigneeId) : assigneeId,
    project_id: projectId === undefined ? undefined : Number(projectId),
    due_date: dueDate,
  };
}

/** The blocks belong to the details, so they only apply once those have been loaded. */
export function applyPatch(task: TaskItem, { blocks, ...fields }: TaskPatch): TaskItem {
  return {
    ...task,
    ...fields,
    details: task.details && blocks ? { ...task.details, blocks } : task.details,
  };
}

/** Every task in the workspace, in board order. The API returns at most 200 at a time. */
export async function fetchTasks(workspaceId: string): Promise<TaskItem[]> {
  const fetchPage = (page: number) =>
    api<{ data: ApiTask[]; meta: { last_page: number } }>(
      'GET',
      `/api/workspaces/${workspaceId}/tasks?per_page=200&page=${page}`
    );
  const first = await fetchPage(1);
  const others = await Promise.all(Array.from({ length: first.meta.last_page - 1 }, (_, i) => fetchPage(i + 2)));

  // A task that someone moves between two requests can be on both pages.
  const byId = new Map([first, ...others].flatMap((page) => page.data).map((task) => [task.id, toTask(task)]));
  return [...byId.values()];
}

export const STATUS_LABELS: Record<TaskStatus, Message> = {
  backlog: 'Backlog',
  todo: 'Todo',
  'in-progress': 'In progress',
  'in-review': 'In review',
  done: 'Done',
};

/** Every tag in use, in alphabetical order. */
export function allTags(tasks: TaskItem[]): string[] {
  return [...new Set(tasks.flatMap((task) => task.tags))].sort((a, b) => a.localeCompare(b));
}

const TAG_TONES = ['default', 'sky', 'mint', 'amber', 'coral'] as const;

/** A colour for the tag's dot. The same name always gets the same one, so it doesn't have to be saved. */
export function tagTone(tag: string): (typeof TAG_TONES)[number] {
  const sum = [...tag.toLowerCase()].reduce((total, letter) => (total * 31 + letter.codePointAt(0)!) % 9973, 0);
  return TAG_TONES[sum % TAG_TONES.length];
}

/** A name for a git branch, such as web-12-fix-the-login. The key in it links its pull request to the task. */
export function branchName({ key, title }: Pick<TaskItem, 'key' | 'title'>): string {
  const words = title
    .toLowerCase()
    .replaceAll('œ', 'oe')
    .replaceAll('æ', 'ae')
    // Splits é into e and an accent, which is then left out.
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  let name = key.toLowerCase();
  for (const word of words) {
    if (name.length + word.length >= 50) break;
    name += `-${word}`;
  }
  return name;
}

export const PRIORITIES: TaskPriority[] = ['Urgent', 'High', 'Medium', 'Low'];

/** The calendar day where the person is, in the format of `dueDate`. */
export function toDateString(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${String(date.getFullYear()).padStart(4, '0')}-${month}-${day}`;
}

export function todayString(): string {
  return toDateString(new Date());
}

export function isDueToday(task: TaskItem): boolean {
  return task.dueDate === todayString();
}

/** Due today or overdue, and not finished. */
export function needsAttention(task: TaskItem): boolean {
  return task.status !== 'done' && task.dueDate !== null && task.dueDate <= todayString();
}

export function dueLabel(dueDate: string | null): string {
  const t = getT();
  if (dueDate === null) return t('No date');
  const [year, month, day] = dueDate.split('-').map(Number);
  const now = new Date();
  const inDays = (days: number) => toDateString(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days));
  if (dueDate === inDays(0)) return t('Today');
  if (dueDate === inDays(1)) return t('Tomorrow');
  if (dueDate === inDays(-1)) return t('Yesterday');
  return t.date(new Date(year, month - 1, day), {
    month: 'short',
    day: 'numeric',
    year: year === now.getFullYear() ? undefined : 'numeric',
  });
}

/** Soonest first, and tasks without a date last. */
export function compareDueDates(a: TaskItem, b: TaskItem): number {
  if (a.dueDate === b.dueDate) return 0;
  if (a.dueDate === null) return 1;
  if (b.dueDate === null) return -1;
  return a.dueDate < b.dueDate ? -1 : 1;
}

/** When a comment was written. */
export function timeLabel(timestamp: string): string {
  const t = getT();
  const date = new Date(timestamp);
  const minutes = Math.floor((Date.now() - date.getTime()) / 60_000);
  if (minutes < 1) return t('Just now');
  if (minutes < 60) return t('{count} min ago', { count: minutes });
  return t.date(date, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export function projectTasksHref(projectId: string): string {
  return `/tasks?${new URLSearchParams({ project: projectId })}`;
}
