'use client';

import React from 'react';
import Link from 'next/link';
import { AUTH_LINK_CLASS, AuthCard } from '@/components/auth/AuthCard';
import { ApiForm, NewPasswordFields } from '@/components/ApiForm';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { useT } from '@/lib/i18n';
import { useTransitionRouter } from '@/lib/useTransitionRouter';

export function ResetPasswordView({ token, email }: { token?: string; email?: string }) {
  const t = useT();
  const router = useTransitionRouter();
  const { status, user, logout } = useAuth();

  const footer = (
    <p>
      {t('Link not working?')}{' '}
      <Link href="/forgot-password" className={AUTH_LINK_CLASS}>
        {t('Get a new one')}
      </Link>
    </p>
  );

  if (!token || !email) {
    return (
      <AuthCard
        title={t('This link is incomplete')}
        description={t('Open the link from your email again, or ask for a new one.')}
        footer={footer}
      />
    );
  }

  // The API only resets passwords for signed-out people.
  if (status === 'signed-in') {
    return (
      <AuthCard
        title={t('Sign out first')}
        description={t("You're signed in as {current}. Sign out to choose a new password for {email}.", {
          current: user?.email ?? '',
          email,
        })}
      >
        <ApiForm
          fields={[]}
          submitLabel={t('Sign out and continue')}
          submittingLabel={t('Signing out…')}
          onSubmit={logout}
        >
          {() => null}
        </ApiForm>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={t('Choose a new password')} description={t('For {email}', { email })} footer={footer}>
      <ApiForm
        fields={['password']}
        submitLabel={t('Change password')}
        submittingLabel={t('Changing password…')}
        onSubmit={async (data) => {
          await api('POST', '/api/reset-password', {
            token,
            email,
            password: String(data.get('password')),
            password_confirmation: String(data.get('password_confirmation')),
          });
          router.replace('/login?password-changed=1');
        }}
      >
        {(errors) => <NewPasswordFields error={errors.password} />}
      </ApiForm>
    </AuthCard>
  );
}
