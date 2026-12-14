export type WorkspaceCategory = 'Professional' | 'Freelance' | 'Personal';

export type TaskStatus = 'todo' | 'in-progress' | 'in-review' | 'done';
export type TaskPriority = 'Urgent' | 'High' | 'Medium' | 'Low';
export type TaskKind = 'task' | 'bug';

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  initials: string;
  avatarUrl: string;
  colorClass: string;
}

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface TaskComment {
  id: string;
  authorId: string;
  text: string;
  timestamp: string;
}

export interface TaskItem {
  id: string;
  key: string;
  title: string;
  subtitle: string;
  description: string;
  workspaceId: string;
  projectId: string;
  projectName: string;
  projectShortName: string;
  projectTone: 'primary' | 'sky' | 'mint' | 'amber';
  status: TaskStatus;
  priority: TaskPriority;
  kind: TaskKind;
  dueLabel: string;
  dueDetail: string;
  dueToday: boolean;
  assigneeId: string;
  subtasks: Subtask[];
  comments: TaskComment[];
  completed: boolean;
  blocks?: DocBlock[];
  updatedAtLabel?: string;
}

export interface ProjectItem {
  id: string;
  workspaceId: string;
  name: string;
  category: WorkspaceCategory;
  statusLabel: string;
  statusTone: 'mint' | 'amber' | 'primary' | 'sky';
  description: string;
  milestoneLabel: string;
  progress: number;
  icon: 'rocket' | 'globe' | 'terminal' | 'file';
  tone: 'primary' | 'sky' | 'mint' | 'amber';
  memberIds: string[];
  githubRepo: string;
  openTasksCount: number;
  openBugsCount: number;
}

export interface WorkspaceItem {
  id: string;
  name: string;
  category: WorkspaceCategory;
  projectsCount: number;
  statusLabel: string;
  statusTone: 'mint' | 'sky' | 'amber';
  lastActiveLabel: string;
  description: string;
  icon: 'rocket' | 'briefcase' | 'terminal' | 'layers';
  tone: 'primary' | 'sky' | 'mint' | 'amber';
  memberIds: string[];
  inviteCode: string;
}

export type DocBlockType =
  | 'heading1'
  | 'heading2'
  | 'paragraph'
  | 'bullet'
  | 'checklist'
  | 'callout'
  | 'quote'
  | 'code'
  | 'divider'
  | 'task-embed';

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
