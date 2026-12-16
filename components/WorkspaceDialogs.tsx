'use client';

import React, { useState } from 'react';
import { PersonAvatar } from '@/components/Avatar';
import { ApiField, ApiForm } from '@/components/ApiForm';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { StyledSelect } from '@/components/ui/select';
import { useOrdexa } from '@/context/OrdexaContext';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { useReturnFocus } from '@/hooks/use-return-focus';
import { ApiError } from '@/lib/api';
import { invitationTokenFrom, suggestPrefix } from '@/lib/workspaces';
import { useTransitionRouter } from '@/lib/useTransitionRouter';
import type { WorkspaceCategory, WorkspaceRole } from '@/types/ordexa';

interface FormDialogProps {
  open: boolean;
  onClose: () => void;
}

function FormDialog({ open, onClose, title, children }: FormDialogProps & { title: string; children: React.ReactNode }) {
  const returnFocus = useReturnFocus();

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent {...returnFocus}>
        <DialogHeader>
          <DialogTitle className="pr-8">{title}</DialogTitle>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

export function CreateWorkspaceDialog({ open, onClose }: FormDialogProps) {
  const router = useTransitionRouter();
  const { createWorkspace } = useWorkspaces();
  const { showToast } = useOrdexa();
  const [category, setCategory] = useState<WorkspaceCategory>('Professional');

  return (
    <FormDialog open={open} onClose={onClose} title="Create workspace">
      <ApiForm
        fields={['name', 'description']}
        submitLabel="Create workspace"
        submittingLabel="Creating…"
        onCancel={onClose}
        onSubmit={async (data) => {
          const name = String(data.get('name'));
          await createWorkspace({ name, category, description: String(data.get('description')) });
          showToast(`Created ${name}`);
          onClose();
          router.push('/');
        }}
      >
        {(errors) => (
          <>
            <ApiField label="Name" name="name" autoFocus maxLength={255} placeholder="e.g. Studio Violet" error={errors.name} />
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Category</span>
              <StyledSelect
                ariaLabel="Workspace category"
                value={category}
                onValueChange={(v) => setCategory(v as WorkspaceCategory)}
                className="w-full bg-light-background dark:bg-dark-background"
                options={[
                  { value: 'Professional', label: 'Professional' },
                  { value: 'Freelance', label: 'Freelance' },
                  { value: 'Personal', label: 'Personal' },
                ]}
              />
            </div>
            <ApiField label="Description (optional)" name="description" required={false} error={errors.description} />
          </>
        )}
      </ApiForm>
    </FormDialog>
  );
}

export function JoinWorkspaceDialog({ open, onClose }: FormDialogProps) {
  const router = useTransitionRouter();

  return (
    <FormDialog open={open} onClose={onClose} title="Join with a link">
      <ApiForm
        fields={['link']}
        submitLabel="Continue"
        submittingLabel="Opening…"
        onCancel={onClose}
        onSubmit={async (data) => {
          const token = invitationTokenFrom(String(data.get('link')));
          if (!token) throw new ApiError(422, '', { link: "This isn't an invitation link. Ask for a new one." });
          router.push(`/invite/${token}`);
        }}
      >
        {(errors) => (
          <ApiField
            label="Invitation link"
            name="link"
            autoFocus
            hint="Paste the link that a workspace owner sent you."
            error={errors.link}
          />
        )}
      </ApiForm>
    </FormDialog>
  );
}

export function CreateProjectDialog({ open, onClose }: FormDialogProps) {
  return (
    <FormDialog open={open} onClose={onClose} title="Create project">
      <CreateProjectForm onClose={onClose} />
    </FormDialog>
  );
}

function CreateProjectForm({ onClose }: { onClose: () => void }) {
  const { createProject } = useWorkspaces();
  const { showToast } = useOrdexa();
  const [name, setName] = useState('');
  const [typedPrefix, setTypedPrefix] = useState<string | null>(null);

  return (
    <ApiForm
      fields={['name', 'prefix', 'description']}
      submitLabel="Create project"
      submittingLabel="Creating…"
      onCancel={onClose}
      onSubmit={async (data) => {
        await createProject({
          name,
          prefix: String(data.get('prefix')),
          description: String(data.get('description')),
        });
        showToast(`Created project ${name}`);
        onClose();
      }}
    >
      {(errors) => (
        <>
          <ApiField
            label="Name"
            name="name"
            autoFocus
            maxLength={255}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Website"
            error={errors.name}
          />
          <ApiField
            label="Task prefix"
            name="prefix"
            minLength={2}
            maxLength={10}
            value={typedPrefix ?? suggestPrefix(name)}
            onChange={(e) => setTypedPrefix(e.target.value.toUpperCase())}
            hint="Starts the number of every task, such as WEB-12. You can't change it later."
            error={errors.prefix}
          />
          <ApiField label="Description (optional)" name="description" required={false} error={errors.description} />
        </>
      )}
    </ApiForm>
  );
}

export function WorkspaceSettingsDialog({ open, onClose }: FormDialogProps) {
  const { theme, toggleTheme } = useOrdexa();
  const { activeWorkspace, members } = useWorkspaces();

  return (
    <FormDialog open={open} onClose={onClose} title="Workspace settings">
      <div className="flex flex-col gap-5">
        <section className="flex flex-col gap-2">
          <h3 className="font-label text-label-md">People in {activeWorkspace?.name}</h3>
          <ul className="flex flex-col gap-2.5 max-h-56 overflow-y-auto">
            {members.map((member) => (
              <li key={member.id} className="flex items-center gap-2.5">
                <PersonAvatar id={member.id} name={member.name} size="lg" />
                <div className="min-w-0 flex-1">
                  <span className="font-label text-label-md block truncate">{member.name}</span>
                  <span className="font-body text-body-sm block truncate text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    {member.email}
                  </span>
                </div>
                <span className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  {member.role === 'owner' ? 'Owner' : 'Member'}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {activeWorkspace?.role === 'owner' && <InvitePeople />}

        <section className="flex items-center justify-between gap-3 pt-4 border-t border-light-border dark:border-dark-border">
          <span className="font-label text-label-md">{theme === 'dark' ? 'Dark mode' : 'Light mode'}</span>
          <Button variant="outline" size="sm" onClick={toggleTheme}>
            Switch
          </Button>
        </section>
      </div>
    </FormDialog>
  );
}

function InvitePeople() {
  const { createInvitation } = useWorkspaces();
  const { showToast } = useOrdexa();
  const [role, setRole] = useState<WorkspaceRole>('member');
  const [link, setLink] = useState<string | null>(null);

  const copyLink = async () => {
    try {
      // Browsers only offer the clipboard on https and localhost.
      await navigator.clipboard.writeText(link!);
      showToast('Link copied');
    } catch {
      showToast("Couldn't copy. Select the link and copy it yourself.");
    }
  };

  return (
    <section className="flex flex-col gap-3 pt-4 border-t border-light-border dark:border-dark-border">
      <h3 className="font-label text-label-md">Invite someone</h3>
      {link ? (
        <>
          <div className="flex items-center gap-2">
            <Input
              readOnly
              aria-label="Invitation link"
              value={link}
              onFocus={(e) => e.target.select()}
              className="font-mono text-mono-sm"
            />
            <Button variant="outline" onClick={copyLink}>
              Copy
            </Button>
          </div>
          <p className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
            Send this link to one person. It works once, for a week, and won&apos;t be shown again.
          </p>
          <Button variant="outline" size="sm" className="self-start" onClick={() => setLink(null)}>
            Invite someone else
          </Button>
        </>
      ) : (
        <ApiForm
          fields={[]}
          submitLabel="Create invitation link"
          submittingLabel="Creating…"
          onSubmit={async () => setLink(await createInvitation(role))}
        >
          {() => (
            <StyledSelect
              ariaLabel="Role"
              value={role}
              onValueChange={(v) => setRole(v as WorkspaceRole)}
              className="w-full bg-light-background dark:bg-dark-background"
              options={[
                { value: 'member', label: 'Member: works on projects and tasks' },
                { value: 'owner', label: 'Owner: also manages people and settings' },
              ]}
            />
          )}
        </ApiForm>
      )}
    </section>
  );
}
