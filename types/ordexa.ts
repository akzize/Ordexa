import type { components } from '@/types/api';

// The choices the API accepts, from its description, so the two can't drift apart.
type Api = components['schemas'];

export type WorkspaceCategory = Api['WorkspaceCategory'];

export type TaskStatus = Api['TaskStatus'];
export type TaskPriority = Api['TaskPriority'];
export type TaskKind = Api['TaskKind'];

export type WorkspaceRole = Api['WorkspaceRole'];

export interface Member {
  id: string;
  name: string;
  email: string;
  role: WorkspaceRole;
}

/** An invitation link that nobody has used yet. The link itself can't be shown again. */
export interface Invitation {
  id: string;
  role: WorkspaceRole;
  /** Null when their account was deleted. */
  invitedBy: string | null;
  createdAt: string;
  expiresAt: string;
}

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface TaskComment {
  id: string;
  /** Null when the account was deleted. The name is included because the author may have left the workspace. */
  author: { id: string; name: string } | null;
  text: string;
  createdAt: string;
}

/** A pull request on GitHub that mentions the task. */
export interface PullRequest {
  id: string;
  /** With its account, such as acme/web. */
  repository: string;
  number: number;
  title: string;
  state: Api['PullRequestState'];
  url: string;
}

/** The parts of a task that are only loaded when it is opened. */
export interface TaskDetails {
  /** Null when nobody has written on the task page yet. */
  blocks: DocBlock[] | null;
  subtasks: Subtask[];
  comments: TaskComment[];
  pullRequests: PullRequest[];
}

export interface TaskItem {
  id: string;
  /** Unique in the workspace, and never changes. */
  key: string;
  title: string;
  description: string;
  workspaceId: string;
  projectId: string;
  status: TaskStatus;
  priority: TaskPriority;
  kind: TaskKind;
  tags: string[];
  /** YYYY-MM-DD */
  dueDate: string | null;
  assigneeId: string | null;
  details: TaskDetails | null;
}

/** The changes a person can make to a task. */
export type TaskPatch = Partial<
  Pick<TaskItem, 'title' | 'description' | 'projectId' | 'status' | 'priority' | 'kind' | 'tags' | 'dueDate' | 'assigneeId'>
> & { blocks?: DocBlock[] };

export interface ProjectItem {
  id: string;
  workspaceId: string;
  name: string;
  /** Starts every task key in the project, such as WEB in WEB-12. */
  prefix: string;
  description: string;
  icon: Api['ProjectIcon'];
  tone: Api['Tone'];
}

export interface WorkspaceItem {
  id: string;
  name: string;
  category: WorkspaceCategory;
  description: string;
  icon: Api['WorkspaceIcon'];
  tone: Api['Tone'];
  /** The signed-in person's role. */
  role: WorkspaceRole;
  projectsCount: number;
  membersCount: number;
}

/**
 * A block of a page, in the format of the editor (BlockNote). Only the editor knows what `props` and `content` hold for
 * each type. Read the text with `blockText`.
 */
export interface DocBlock {
  id: string;
  type: Api['DocBlockType'];
  props: Record<string, unknown>;
  content?: unknown;
  children: DocBlock[];
}

export type DocKind = Api['DocKind'];

/** A documentation page or a journal entry, shared with the whole workspace. */
export interface DocPage {
  id: string;
  workspaceId: string;
  kind: DocKind;
  title: string;
  badgeText: string;
  linkedInfo: string;
  /** Null when the account was deleted. */
  authorId: string | null;
  updatedById: string | null;
  /** When it was last saved, as an ISO time. */
  updatedAt: string;
  /** Sent back with every change, so the API can refuse one made from an older version. */
  version: number;
  /** Null until the page is opened: the list comes without them. */
  blocks: DocBlock[] | null;
}

/** The changes a person can make to a doc. */
export type DocPatch = Partial<Pick<DocPage, 'title' | 'badgeText' | 'linkedInfo'>> & { blocks?: DocBlock[] };

export interface TimeEntry {
  id: string;
  workspaceId: string;
  projectId: string;
  projectName: string;
  taskTitle: string;
  durationSeconds: number;
  billable: boolean;
  dateLabel: string;
  tone: 'primary' | 'sky' | 'mint' | 'amber';
}

export interface CalendarEvent {
  id: string;
  workspaceId: string;
  day: number;
  month: number; // 0-indexed (11 = December)
  year: number;
  title: string;
  time: string;
  tone: 'primary' | 'sky' | 'amber' | 'coral' | 'mint';
}

export interface NotificationItem {
  id: string;
  workspaceId: string;
  authorId: string;
  message: string;
  highlight?: string;
  timeAgo: string;
  unread: boolean;
  targetRoute: string;
  taskKey?: string;
  docId?: string;
}

export interface ActivityItem {
  id: string;
  workspaceId: string;
  actorId: string;
  actionPrefix: string;
  highlight: string;
  actionSuffix: string;
  highlightTone?: 'primary' | 'mint' | 'sky' | 'default';
  timeAgo: string;
}

export type InterfaceDensity = 'comfortable' | 'compact';
export type ThemeMode = 'light' | 'dark';
