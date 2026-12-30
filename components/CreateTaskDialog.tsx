'use client';

import React, { useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { Bug, CheckCircle2 } from 'lucide-react';
import { ApiDateField } from '@/components/ApiDateField';
import { ApiField, ApiForm } from '@/components/ApiForm';
import { TagInput } from '@/components/TagInput';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { StyledSelect } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useOrdexa } from '@/context/OrdexaContext';
import { useTasks } from '@/context/TaskContext';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { useT } from '@/lib/i18n';
import { priorityOptions, statusOptions, todayString } from '@/lib/tasks';
import type { TaskPriority, TaskStatus } from '@/types/ordexa';

export function CreateTaskDialog() {
  const t = useT();
  const { createTaskModalOpen, createTaskModalDefaultKind, closeCreateTaskModal, openCreateProjectModal } =
    useOrdexa();
  const { activeWorkspace, projects } = useWorkspaces();
  const isBug = createTaskModalDefaultKind === 'bug';

  return (
    <Dialog open={createTaskModalOpen} onOpenChange={(open) => !open && closeCreateTaskModal()}>
      <DialogContent aria-label={isBug ? t('Log bug') : t('Create task')}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 pr-8">
            {isBug ? (
              <Bug className="size-5 text-destructive" />
            ) : (
              <CheckCircle2 className="size-5 text-primary" />
            )}
            <span>{isBug ? t('Log bug report') : t('Create new task')}</span>
          </DialogTitle>
        </DialogHeader>
        {projects.length === 0 ? (
          <div className="flex flex-col items-start gap-4">
            <p className="font-body text-body-md text-muted-foreground">
              {t('Every task belongs to a project, and {workspace} has none yet.', {
                workspace: activeWorkspace?.name ?? '',
              })}
            </p>
            <Button
              onClick={() => {
                closeCreateTaskModal();
                openCreateProjectModal();
              }}
            >
              {t('Create a project')}
            </Button>
          </div>
        ) : (
          <CreateTaskForm />
        )}
      </DialogContent>
    </Dialog>
  );
}

function CreateTaskForm() {
  const t = useT();
  const { createTaskModalDefaultKind: kind, closeCreateTaskModal, showToast } = useOrdexa();
  const { projects } = useWorkspaces();
  const { createTask } = useTasks();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const scopedProjectId = pathname === '/tasks' ? searchParams.get('project') : null;
  const [projectId, setProjectId] = useState(() =>
    projects.find((project) => project.id === scopedProjectId)?.id ?? projects[0].id
  );
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [tags, setTags] = useState<string[]>([]);
  const [dueDate, setDueDate] = useState<string | null>(todayString);
  const isBug = kind === 'bug';

  return (
    <ApiForm
      fields={['title', 'due_date']}
      submitLabel={isBug ? t('Log bug') : t('Create task')}
      submittingLabel={t('Creating…')}
      onCancel={closeCreateTaskModal}
      onSubmit={async (data) => {
        const task = await createTask({
          title: String(data.get('title')),
          description: String(data.get('description')),
          projectId,
          status,
          priority,
          kind,
          tags,
          dueDate: String(data.get('due_date')) || null,
        });
        showToast(isBug ? t('Bug {key} created!', { key: task.key }) : t('Task {key} created!', { key: task.key }));
        closeCreateTaskModal();
      }}
    >
      {(errors) => (
        <>
          <ApiField
            label={t('Title')}
            name="title"
            autoFocus
            maxLength={500}
            placeholder={isBug ? t('e.g. Fix OAuth redirect on Safari') : t('e.g. Write the welcome email')}
            error={errors.title}
          />
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">{t('Project')}</span>
              <StyledSelect
                ariaLabel={t('Project')}
                value={projectId}
                onValueChange={setProjectId}
                className="w-full"
                options={projects.map((p) => ({ value: p.id, label: p.name }))}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">{t('Priority')}</span>
              <StyledSelect
                ariaLabel={t('Priority')}
                value={priority}
                onValueChange={(v) => setPriority(v as TaskPriority)}
                className="w-full"
                options={priorityOptions()}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">{t('Status')}</span>
              <StyledSelect
                ariaLabel={t('Status')}
                value={status}
                onValueChange={(v) => setStatus(v as TaskStatus)}
                className="w-full"
                options={statusOptions()}
              />
            </div>
            <ApiDateField
              label={t('Due date (optional)')}
              name="due_date"
              value={dueDate}
              onValueChange={setDueDate}
              error={errors.due_date}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">{t('Tags (optional)')}</span>
            <TagInput tags={tags} onChange={setTags} />
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">{t('Notes (optional)')}</span>
            <Textarea
              name="description"
              rows={2}
              maxLength={20000}
              placeholder={t('Details or acceptance criteria...')}
            />
          </label>
        </>
      )}
    </ApiForm>
  );
}
