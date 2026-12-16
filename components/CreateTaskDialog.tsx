'use client';

import React, { useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { Bug, CheckCircle2 } from 'lucide-react';
import { ApiDateField } from '@/components/ApiDateField';
import { ApiField, ApiForm } from '@/components/ApiForm';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { StyledSelect } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useOrdexa } from '@/context/OrdexaContext';
import { useTasks } from '@/context/TaskContext';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { todayString } from '@/lib/tasks';
import type { TaskPriority } from '@/types/ordexa';

export function CreateTaskDialog() {
  const { createTaskModalOpen, createTaskModalDefaultKind, closeCreateTaskModal, openCreateProjectModal } =
    useOrdexa();
  const { activeWorkspace, projects } = useWorkspaces();
  const isBug = createTaskModalDefaultKind === 'bug';

  return (
    <Dialog open={createTaskModalOpen} onOpenChange={(open) => !open && closeCreateTaskModal()}>
      <DialogContent aria-label={isBug ? 'Log bug' : 'Create task'}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 pr-8">
            {isBug ? (
              <Bug className="size-5 text-destructive" />
            ) : (
              <CheckCircle2 className="size-5 text-primary" />
            )}
            <span>{isBug ? 'Log bug report' : 'Create new task'}</span>
          </DialogTitle>
        </DialogHeader>
        {projects.length === 0 ? (
          <div className="flex flex-col items-start gap-4">
            <p className="font-body text-body-md text-muted-foreground">
              Every task belongs to a project, and {activeWorkspace?.name} has none yet.
            </p>
            <Button
              onClick={() => {
                closeCreateTaskModal();
                openCreateProjectModal();
              }}
            >
              Create a project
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
  const [dueDate, setDueDate] = useState<string | null>(todayString);
  const isBug = kind === 'bug';

  return (
    <ApiForm
      fields={['title', 'due_date']}
      submitLabel={isBug ? 'Log bug' : 'Create task'}
      submittingLabel="Creating…"
      onCancel={closeCreateTaskModal}
      onSubmit={async (data) => {
        const task = await createTask({
          title: String(data.get('title')),
          description: String(data.get('description')),
          projectId,
          priority,
          kind,
          dueDate: String(data.get('due_date')) || null,
        });
        showToast(`${isBug ? 'Bug' : 'Task'} ${task.key} created!`);
        closeCreateTaskModal();
      }}
    >
      {(errors) => (
        <>
          <ApiField
            label="Title"
            name="title"
            autoFocus
            maxLength={500}
            placeholder={isBug ? 'e.g. Fix OAuth redirect on Safari' : 'e.g. Write the welcome email'}
            error={errors.title}
          />
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Project</span>
              <StyledSelect
                ariaLabel="Project"
                value={projectId}
                onValueChange={setProjectId}
                className="w-full"
                options={projects.map((p) => ({ value: p.id, label: p.name }))}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Priority</span>
              <StyledSelect
                ariaLabel="Priority"
                value={priority}
                onValueChange={(v) => setPriority(v as TaskPriority)}
                className="w-full"
                options={[
                  { value: 'Urgent', label: 'Urgent' },
                  { value: 'High', label: 'High' },
                  { value: 'Medium', label: 'Medium' },
                  { value: 'Low', label: 'Low' },
                ]}
              />
            </div>
          </div>
          <ApiDateField
            label="Due date (optional)"
            name="due_date"
            value={dueDate}
            onValueChange={setDueDate}
            error={errors.due_date}
          />
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">Notes (optional)</span>
            <Textarea
              name="description"
              rows={2}
              maxLength={20000}
              placeholder="Details or acceptance criteria..."
            />
          </label>
        </>
      )}
    </ApiForm>
  );
}
