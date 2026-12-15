'use client';

import React from 'react';
import Link from 'next/link';
import { AUTH_LINK_CLASS, AuthCard } from '@/components/auth/AuthCard';
import { AuthForm, NewPasswordFields } from '@/components/auth/AuthForm';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { useTransitionRouter } from '@/lib/useTransitionRouter';

export function ResetPasswordView({ token, email }: { token?: string; email?: string }) {
  const router = useTransitionRouter();
  const { status, user, logout } = useAuth();

  const footer = (
    <p>
      Link not working?{' '}
      <Link href="/forgot-password" className={AUTH_LINK_CLASS}>
        Get a new one
      </Link>
    </p>
  );

  if (!token || !email) {
    return (
      <AuthCard
        title="This link is incomplete"
        description="Open the link from your email again, or ask for a new one."
        footer={footer}
      />
    );
  }

  // The API only resets passwords for signed-out people.
  if (status === 'signed-in') {
    return (
      <AuthCard
        title="Sign out first"
        description={`You're signed in as ${user?.email}. Sign out to choose a new password for ${email}.`}
      >
        <AuthForm fields={[]} submitLabel="Sign out and continue" submittingLabel="Signing out…" onSubmit={logout}>
          {() => null}
        </AuthForm>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Choose a new password" description={`For ${email}`} footer={footer}>
      <AuthForm
        fields={['password']}
        submitLabel="Change password"
        submittingLabel="Changing password…"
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
      </AuthForm>
    </AuthCard>
  );
}
