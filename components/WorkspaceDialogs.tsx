'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { LogOut, Trash2, UserMinus } from 'lucide-react';
import { PersonAvatar } from '@/components/Avatar';
import { LanguageSelect } from '@/components/LanguageSelect';
import { ConnectedAccounts } from '@/components/auth/SocialAuth';
import { GitHubRepositories } from '@/components/GitHubRepositories';
import { ApiField, ApiForm } from '@/components/ApiForm';
import { ConfirmDialog, FormDialog, type FormDialogProps } from '@/components/FormDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StyledSelect } from '@/components/ui/select';
import { useAuth } from '@/context/AuthContext';
import { useOrdexa } from '@/context/OrdexaContext';
import { useWorkspaces } from '@/context/WorkspaceContext';
import { ApiError, errorMessage } from '@/lib/api';
import { useT, type Message } from '@/lib/i18n';
import { timeLabel } from '@/lib/tasks';
import { invitationTokenFrom, suggestPrefix } from '@/lib/workspaces';
import { useTransitionRouter } from '@/lib/useTransitionRouter';
import type { Invitation, Member, WorkspaceCategory, WorkspaceRole } from '@/types/ordexa';

const CATEGORIES: WorkspaceCategory[] = ['Professional', 'Freelance', 'Personal'];

export function CreateWorkspaceDialog({ open, onClose }: FormDialogProps) {
  const t = useT();
  const router = useTransitionRouter();
  const { createWorkspace } = useWorkspaces();
  const { showToast } = useOrdexa();
  const [category, setCategory] = useState<WorkspaceCategory>('Professional');

  return (
    <FormDialog open={open} onClose={onClose} title={t('Create workspace')}>
      <ApiForm
        fields={['name', 'description']}
        submitLabel={t('Create workspace')}
        submittingLabel={t('Creating…')}
        onCancel={onClose}
        onSubmit={async (data) => {
          const name = String(data.get('name'));
          await createWorkspace({ name, category, description: String(data.get('description')) });
          showToast(t('Created {name}', { name }));
          onClose();
          router.push('/');
        }}
      >
        {(errors) => (
          <>
            <ApiField
              label={t('Name')}
              name="name"
              autoFocus
              maxLength={255}
              placeholder={t('e.g. Studio Violet')}
              error={errors.name}
            />
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">{t('Category')}</span>
              <StyledSelect
                ariaLabel={t('Workspace category')}
                value={category}
                onValueChange={(v) => setCategory(v as WorkspaceCategory)}
                className="w-full bg-light-background dark:bg-dark-background"
                options={CATEGORIES.map((name) => ({ value: name, label: t(name) }))}
              />
            </div>
            <ApiField
              label={t('Description (optional)')}
              name="description"
              required={false}
              error={errors.description}
            />
          </>
        )}
      </ApiForm>
    </FormDialog>
  );
}

export function JoinWorkspaceDialog({ open, onClose }: FormDialogProps) {
  const t = useT();
  const router = useTransitionRouter();

  return (
    <FormDialog open={open} onClose={onClose} title={t('Join with a link')}>
      <ApiForm
        fields={['link']}
        submitLabel={t('Continue')}
        submittingLabel={t('Opening…')}
        onCancel={onClose}
        onSubmit={async (data) => {
          const token = invitationTokenFrom(String(data.get('link')));
          if (!token) throw new ApiError(422, '', { link: t("This isn't an invitation link. Ask for a new one.") });
          router.push(`/invite/${token}`);
        }}
      >
        {(errors) => (
          <ApiField
            label={t('Invitation link')}
            name="link"
            autoFocus
            hint={t('Paste the link that a workspace owner sent you.')}
            error={errors.link}
          />
        )}
      </ApiForm>
    </FormDialog>
  );
}

export function CreateProjectDialog({ open, onClose }: FormDialogProps) {
  const t = useT();

  return (
    <FormDialog open={open} onClose={onClose} title={t('Create project')}>
      <CreateProjectForm onClose={onClose} />
    </FormDialog>
  );
}

function CreateProjectForm({ onClose }: { onClose: () => void }) {
  const t = useT();
  const { createProject } = useWorkspaces();
  const { showToast } = useOrdexa();
  const [name, setName] = useState('');
  const [typedPrefix, setTypedPrefix] = useState<string | null>(null);

  return (
    <ApiForm
      fields={['name', 'prefix', 'description']}
      submitLabel={t('Create project')}
      submittingLabel={t('Creating…')}
      onCancel={onClose}
      onSubmit={async (data) => {
        await createProject({
          name,
          prefix: String(data.get('prefix')),
          description: String(data.get('description')),
        });
        showToast(t('Created project {name}', { name }));
        onClose();
      }}
    >
      {(errors) => (
        <>
          <ApiField
            label={t('Name')}
            name="name"
            autoFocus
            maxLength={255}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('e.g. Website')}
            error={errors.name}
          />
          <ApiField
            label={t('Task prefix')}
            name="prefix"
            minLength={2}
            maxLength={10}
            value={typedPrefix ?? suggestPrefix(name)}
            onChange={(e) => setTypedPrefix(e.target.value.toUpperCase())}
            hint={t("Starts the number of every task, such as WEB-12. You can't change it later.")}
            error={errors.prefix}
          />
          <ApiField
            label={t('Description (optional)')}
            name="description"
            required={false}
            error={errors.description}
          />
        </>
      )}
    </ApiForm>
  );
}

export function WorkspaceSettingsDialog({ open, onClose }: FormDialogProps) {
  const t = useT();
  const { theme, toggleTheme } = useOrdexa();
  const { activeWorkspace, members } = useWorkspaces();

  return (
    <FormDialog open={open} onClose={onClose} title={t('Workspace settings')}>
      <div className="flex min-w-0 flex-col gap-5">
        <section className="flex flex-col gap-2">
          <h3 className="font-label text-label-md">
            {t('People in {workspace}', { workspace: activeWorkspace?.name ?? '' })}
          </h3>
          {/* The padding keeps focus outlines visible. */}
          <ul className="-m-1 flex max-h-56 flex-col gap-2.5 overflow-y-auto p-1">
            {members.map((member) => (
              <MemberRow key={member.id} member={member} onLeft={onClose} />
            ))}
          </ul>
        </section>

        {activeWorkspace?.role === 'owner' && (
          <>
            <InvitePeople />
            <GitHubRepositories key={activeWorkspace.id} />
          </>
        )}

        <ConnectedAccounts />

        <section className="flex flex-col gap-3 pt-4 border-t border-light-border dark:border-dark-border">
          <div className="flex items-center justify-between gap-3">
            <span className="font-label text-label-md">{t('Language')}</span>
            <LanguageSelect />
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="font-label text-label-md">{theme === 'dark' ? t('Dark mode') : t('Light mode')}</span>
            <Button variant="outline" size="sm" onClick={toggleTheme}>
              {t('Switch')}
            </Button>
          </div>
        </section>
      </div>
    </FormDialog>
  );
}

const ROLE_NAMES: Record<WorkspaceRole, Message> = { owner: 'Owner', member: 'Member' };

/** Owners can change everyone. Other people can only leave. */
function MemberRow({ member, onLeft }: { member: Member; onLeft: () => void }) {
  const t = useT();
  const router = useTransitionRouter();
  const { user } = useAuth();
  const { activeWorkspace, changeRole, removeMember } = useWorkspaces();
  const { showToast } = useOrdexa();
  const [asking, setAsking] = useState<'remove' | 'step-down' | null>(null);
  const [saving, setSaving] = useState(false);
  const row = useRef<HTMLLIElement>(null);

  const isMe = member.id === String(user?.id);
  const isOwner = activeWorkspace?.role === 'owner';
  const workspaceName = activeWorkspace?.name ?? '';

  const saveRole = async (role: WorkspaceRole) => {
    if (saving) return;
    setSaving(true);
    try {
      await changeRole(member.id, role);
      showToast(
        t('{name} is now {role}', { name: member.name, role: role === 'owner' ? t('an owner') : t('a member') })
      );
    } catch (error) {
      showToast(errorMessage(error));
    }
    setSaving(false);
  };

  return (
    <li ref={row} className="flex items-center gap-2.5">
      <PersonAvatar id={member.id} name={member.name} size="lg" />
      <div className="min-w-0 flex-1">
        <span className="font-label text-label-md block truncate">
          {member.name}
          {isMe && ` ${t('(you)')}`}
        </span>
        <span className="font-body text-body-sm block truncate text-light-on-surface-muted dark:text-dark-on-surface-muted">
          {member.email}
        </span>
      </div>
      {isOwner ? (
        <StyledSelect
          ariaLabel={t('Role of {name}', { name: member.name })}
          size="sm"
          value={member.role}
          onValueChange={(role) => (isMe ? setAsking('step-down') : void saveRole(role as WorkspaceRole))}
          className="w-32 shrink-0"
          options={[
            { value: 'member', label: t(ROLE_NAMES.member) },
            { value: 'owner', label: t(ROLE_NAMES.owner) },
          ]}
        />
      ) : (
        <span className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
          {t(ROLE_NAMES[member.role])}
        </span>
      )}
      {(isOwner || isMe) && (
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={isMe ? t('Leave workspace') : t('Remove {name}', { name: member.name })}
          title={isMe ? t('Leave workspace') : t('Remove {name}', { name: member.name })}
          onClick={() => setAsking('remove')}
        >
          {isMe ? <LogOut /> : <UserMinus />}
        </Button>
      )}

      <ConfirmDialog
        open={asking === 'remove'}
        onClose={() => setAsking(null)}
        title={isMe ? t('Leave {name}?', { name: workspaceName }) : t('Remove {name}?', { name: member.name })}
        confirmLabel={isMe ? t('Leave workspace') : t('Remove person')}
        confirmingLabel={isMe ? t('Leaving…') : t('Removing…')}
        onConfirm={async () => {
          await removeMember(member.id);
          if (isMe) {
            showToast(t('You left {name}', { name: workspaceName }));
            onLeft();
            router.push('/');
          } else {
            showToast(t('Removed {name}', { name: member.name }));
          }
        }}
      >
        {isMe
          ? t(
              "You won't see this workspace any more. Your tasks stay, but with nobody assigned, and so do your comments. You need a new invitation to come back."
            )
          : t(
              "They won't see {workspace} any more. Their tasks stay, but with nobody assigned, and so do their comments. They need a new invitation to come back.",
              { workspace: workspaceName }
            )}
      </ConfirmDialog>
      <ConfirmDialog
        open={asking === 'step-down'}
        near={row}
        onClose={() => setAsking(null)}
        title={t('Stop being an owner?')}
        confirmLabel={t('Become a member')}
        confirmingLabel={t('Saving…')}
        onConfirm={() => changeRole(member.id, 'member')}
      >
        {t(
          "You won't be able to manage people any more, and unused invitation links you made stop working. Only another owner can make you an owner again."
        )}
      </ConfirmDialog>
    </li>
  );
}

function InvitePeople() {
  const t = useT();
  const { members, createInvitation, fetchInvitations } = useWorkspaces();
  const { showToast } = useOrdexa();
  const [role, setRole] = useState<WorkspaceRole>('member');
  const [link, setLink] = useState<{ id: string; url: string } | null>(null);
  const [invitations, setInvitations] = useState<Invitation[] | 'failed'>([]);

  const loadInvitations = useCallback(
    () => fetchInvitations().then(setInvitations, () => setInvitations('failed')),
    [fetchInvitations]
  );

  // Someone who is removed, or is no longer an owner, loses the invitations they made.
  useEffect(() => {
    void loadInvitations();
  }, [loadInvitations, members]);

  const copyLink = async () => {
    try {
      // Browsers only offer the clipboard on https and localhost.
      await navigator.clipboard.writeText(link!.url);
      showToast(t('Link copied'));
    } catch {
      showToast(t("Couldn't copy. Select the link and copy it yourself."));
    }
  };

  return (
    <section className="flex flex-col gap-3 pt-4 border-t border-light-border dark:border-dark-border">
      <h3 className="font-label text-label-md">{t('Invite someone')}</h3>
      {link ? (
        <>
          <div className="flex items-center gap-2">
            <Input
              readOnly
              aria-label={t('Invitation link')}
              value={link.url}
              onFocus={(e) => e.target.select()}
              className="font-mono text-mono-sm"
            />
            <Button variant="outline" onClick={copyLink}>
              {t('Copy')}
            </Button>
          </div>
          <p className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
            {t("Send this link to one person. It works once, for a week, and won't be shown again.")}
          </p>
          <Button variant="outline" size="sm" className="self-start" onClick={() => setLink(null)}>
            {t('Invite someone else')}
          </Button>
        </>
      ) : (
        <ApiForm
          fields={[]}
          submitLabel={t('Create invitation link')}
          submittingLabel={t('Creating…')}
          onSubmit={async () => {
            const { invitation, url } = await createInvitation(role);
            setLink({ id: invitation.id, url });
            setInvitations((previous) => (previous === 'failed' ? previous : [invitation, ...previous]));
          }}
        >
          {() => (
            <StyledSelect
              ariaLabel={t('Role')}
              value={role}
              onValueChange={(v) => setRole(v as WorkspaceRole)}
              className="w-full bg-light-background dark:bg-dark-background"
              options={[
                { value: 'member', label: t('Member: works on projects and tasks') },
                { value: 'owner', label: t('Owner: also manages people and settings') },
              ]}
            />
          )}
        </ApiForm>
      )}

      {invitations === 'failed' ? (
        <div role="status" className="flex items-center justify-between gap-3 font-body text-body-sm text-muted-foreground">
          <span>{t("Couldn't load the unused invitations.")}</span>
          <Button variant="outline" size="sm" onClick={loadInvitations}>
            {t('Try again')}
          </Button>
        </div>
      ) : (
        invitations.length > 0 && (
          <div className="flex flex-col gap-2">
            <h4 className="font-label text-label-sm text-muted-foreground">{t('Unused invitations')}</h4>
            <ul className="-m-1 flex max-h-40 flex-col gap-1 overflow-y-auto p-1">
              {invitations.map((invitation) => (
                <InvitationRow
                  key={invitation.id}
                  invitation={invitation}
                  onDeleted={() => {
                    setInvitations((previous) =>
                      previous === 'failed' ? previous : previous.filter((i) => i.id !== invitation.id)
                    );
                    if (link?.id === invitation.id) setLink(null);
                  }}
                />
              ))}
            </ul>
          </div>
        )
      )}
    </section>
  );
}

function InvitationRow({ invitation, onDeleted }: { invitation: Invitation; onDeleted: () => void }) {
  const t = useT();
  const { deleteInvitation } = useWorkspaces();
  const { showToast } = useOrdexa();
  const [asking, setAsking] = useState(false);
  const expires = t.date(new Date(invitation.expiresAt), { month: 'short', day: 'numeric' });

  return (
    <li className="flex items-center gap-2.5">
      <div className="min-w-0 flex-1">
        <span className="font-label text-label-md block">{t(ROLE_NAMES[invitation.role])}</span>
        <span className="font-body text-body-sm block text-muted-foreground">
          {timeLabel(invitation.createdAt)}
          {invitation.invitedBy && ` ${t('by {name}', { name: invitation.invitedBy })}`} ·{' '}
          {t('Works until {date}', { date: expires })}
        </span>
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t('Delete invitation')}
        title={t('Delete invitation')}
        onClick={() => setAsking(true)}
      >
        <Trash2 />
      </Button>
      <ConfirmDialog
        open={asking}
        onClose={() => setAsking(false)}
        title={t('Delete this invitation?')}
        confirmLabel={t('Delete invitation')}
        confirmingLabel={t('Deleting…')}
        onConfirm={async () => {
          await deleteInvitation(invitation.id);
          showToast(t('Invitation deleted'));
          onDeleted();
        }}
      >
        {t('Its link stops working. To invite the person after all, create a new link.')}
      </ConfirmDialog>
    </li>
  );
}
