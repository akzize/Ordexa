'use client';

import React, { useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { Bug, Calendar, CircleDot, Flag, Folder, Tag } from 'lucide-react';
import { ApiDateField } from '@/components/ApiDateField';
import { ApiField, ApiForm } from '@/components/ApiForm';
import { TagInput } from '@/components/TagInput';
import { PropertyRow } from '@/components/TaskParts';
import { priorityOptions, statusOptions } from '@/components/TaskSignals';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { quietFieldStyles } from '@/components/ui/field-styles';
import { StyledSelect } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useOrdexa } from '@/context/OrdexaContext';
import { useTasks } from '@/context/TaskContext';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { useT } from '@/lib/i18n';
import { todayString } from '@/lib/tasks';
import type { TaskPriority, TaskStatus } from '@/types/ordexa';

export function CreateTaskDialog() {
  const t = useT();
  const { createTaskModalOpen, createTaskModalDefaultKind, closeCreateTaskModal, openCreateProjectModal } =
    useOrdexa();
  const { activeWorkspace, projects } = useWorkspaces();
  const isBug = createTaskModalDefaultKind === 'bug';

  return (
    <Dialog open={createTaskModalOpen} onOpenChange={(open) => !open && closeCreateTaskModal()}>
      <DialogContent className="max-w-lg" aria-label={isBug ? t('Log bug') : t('Create task')}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 pr-8">
            {isBug && <Bug aria-hidden="true" className="size-5 text-destructive" />}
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
          <div className="flex flex-col gap-1 rounded-lg border border-input px-3 py-2.5 transition-colors focus-within:border-ring">
            <ApiField
              label={t('Title')}
              hideLabel
              name="title"
              variant="inline"
              autoFocus
              maxLength={500}
              placeholder={isBug ? t('e.g. Fix OAuth redirect on Safari') : t('e.g. Write the welcome email')}
              error={errors.title}
              className="w-full font-title text-title-lg placeholder:font-normal placeholder:text-muted-foreground focus-visible:outline-0"
            />
            <Textarea
              name="description"
              variant="inline"
              rows={3}
              maxLength={20000}
              aria-label={t('Notes (optional)')}
              placeholder={t('Details or acceptance criteria...')}
              className="w-full resize-none font-body text-body-md placeholder:text-muted-foreground focus-visible:outline-0"
            />
          </div>
          <div className="flex flex-col gap-0.5">
            <PropertyRow icon={Folder} label={t('Project')}>
              <StyledSelect
                quiet
                ariaLabel={t('Project')}
                value={projectId}
                onValueChange={setProjectId}
                className="w-full"
                options={projects.map((p) => ({ value: p.id, label: p.name }))}
              />
            </PropertyRow>
            <PropertyRow icon={CircleDot} label={t('Status')}>
              <StyledSelect
                quiet
                ariaLabel={t('Status')}
                value={status}
                onValueChange={(v) => setStatus(v as TaskStatus)}
                className="w-full"
                options={statusOptions()}
              />
            </PropertyRow>
            <PropertyRow icon={Flag} label={t('Priority')}>
              <StyledSelect
                quiet
                ariaLabel={t('Priority')}
                value={priority}
                onValueChange={(v) => setPriority(v as TaskPriority)}
                className="w-full"
                options={priorityOptions()}
              />
            </PropertyRow>
            <PropertyRow icon={Calendar} label={t('Due date')}>
              <div className="w-full">
                <ApiDateField
                  label={t('Due date (optional)')}
                  hideLabel
                  name="due_date"
                  value={dueDate}
                  onValueChange={setDueDate}
                  error={errors.due_date}
                  className={quietFieldStyles}
                />
              </div>
            </PropertyRow>
            <PropertyRow icon={Tag} label={t('Tags')}>
              <TagInput tags={tags} onChange={setTags} />
            </PropertyRow>
          </div>
        </>
      )}
    </ApiForm>
  );
}
