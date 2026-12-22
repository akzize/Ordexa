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

/** The parts of a task that are only loaded when it is opened. */
export interface TaskDetails {
  /** Null when nobody has written on the task page yet. */
  blocks: DocBlock[] | null;
  subtasks: Subtask[];
  comments: TaskComment[];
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
  /** YYYY-MM-DD */
  dueDate: string | null;
  assigneeId: string | null;
  details: TaskDetails | null;
}

/** The changes a person can make to a task. */
export type TaskPatch = Partial<
  Pick<TaskItem, 'title' | 'description' | 'projectId' | 'status' | 'priority' | 'kind' | 'dueDate' | 'assigneeId'>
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

export type DocBlockType = Api['DocBlockType'];

export interface DocChecklistItem {
  id: string;
  text: string;
  checked: boolean;
}

export interface DocBlock {
  id: string;
  type: DocBlockType;
  content: string;
  calloutTitle?: string;
  checklistItems?: DocChecklistItem[];
  language?: string;
  embeddedTaskKey?: string;
}

export interface DocPage {
  id: string;
  workspaceId: string;
  projectId: string;
  title: string;
  subtitle: string;
  badgeText: string;
  linkedInfo: string;
  icon: 'article' | 'terminal' | 'route' | 'container' | 'database' | 'book';
  authorId: string;
  updatedAtLabel: string;
  blocks: DocBlock[];
  docKind?: 'doc' | 'journal';
}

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
