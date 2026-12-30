'use client';

import React from 'react';
import Link from 'next/link';
import { AUTH_LINK_CLASS, AuthCard } from '@/components/auth/AuthCard';
import { useT } from '@/lib/i18n';

/** The day this text last changed. Update it with the text. */
const UPDATED = new Date(2026, 11, 30);

/**
 * What Ordexa keeps about people. Google asks for this page before people can
 * sign in with Google, so keep it true when what Ordexa stores changes.
 */
export function PrivacyView() {
  const t = useT();

  return (
    <AuthCard
      wide
      title={t('Privacy')}
      description={t(
        'What Ordexa keeps about you, and why. Ordexa is a private tool for one team, not a public service.'
      )}
      footer={
        <p>
          <Link href="/" className={AUTH_LINK_CLASS}>
            {t('Go to Ordexa')}
          </Link>
        </p>
      }
    >
      <div className="flex flex-col gap-6 font-body text-body-md">
        <Section title={t('What Ordexa keeps')}>
          <ul className="flex list-disc flex-col gap-2 pl-5">
            <li>
              {t(
                'Your account: your name, your email address and your password. The password is stored scrambled, so nobody can read it.'
              )}
            </li>
            <li>
              {t(
                'If you sign in with GitHub or Google: your account number there and your profile picture, and your username for GitHub. Ordexa never sees your password there, and cannot do anything in those accounts.'
              )}
            </li>
            <li>
              {t(
                'Your work: the workspaces, projects, tasks, subtasks, comments, docs and journal entries that you add, and a history of the changes to tasks.'
              )}
            </li>
            <li>
              {t(
                'If your team connects GitHub: the names of the GitHub accounts and repositories that it chooses, and the number, title and state of the pull requests that mention a task.'
              )}
            </li>
            <li>
              {t(
                'While you are signed in: a cookie that keeps you signed in. The server keeps your IP address and the name of your browser with it.'
              )}
            </li>
          </ul>
          <p>
            {t(
              'The calendar, your language, the light or dark mode, and how you view, sort and group tasks are only saved in your browser. They are not sent to the server.'
            )}
          </p>
        </Section>

        <Section title={t('Who sees it')}>
          <p>
            {t(
              'The people in your workspaces see your name, your email address and your picture, and what you add to those workspaces.'
            )}
          </p>
        </Section>

        <Section title={t('Who else handles it')}>
          <ul className="flex list-disc flex-col gap-2 pl-5">
            <li>
              {t(
                'Vercel serves the app, and Hostinger runs the server and the database. Like most websites, they keep short logs of visits, with IP addresses.'
              )}
            </li>
            <li>{t('Resend sends the emails to reset a password, so it sees your email address and that message.')}</li>
            <li>{t('GitHub and Google confirm who you are, when you sign in with them.')}</li>
            <li>
              {t(
                'GitHub confirms which accounts you own, when you connect one to a workspace. Ordexa does not keep access to your GitHub account afterwards.'
              )}
            </li>
          </ul>
          <p>{t('Ordexa has no ads and no tracking, and never sells or shares what it keeps.')}</p>
        </Section>

        <Section title={t('How long it is kept')}>
          <p>
            {t(
              'As long as your account exists. Copies of the database are made for backups, and are deleted after a few weeks.'
            )}
          </p>
        </Section>

        <Section title={t('Your choices')}>
          <p>
            {t(
              'You can disconnect GitHub or Google in the settings. To see, correct or delete what Ordexa keeps about you, or to delete your account, ask the person who runs Ordexa for your team.'
            )}
          </p>
        </Section>

        <p className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
          {t('Last updated {date}', {
            date: t.date(UPDATED, { day: 'numeric', month: 'long', year: 'numeric' }),
          })}
        </p>
      </div>
    </AuthCard>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-title text-title-md">{title}</h2>
      {children}
    </section>
  );
}
