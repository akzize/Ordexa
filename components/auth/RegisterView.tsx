'use client';

import React from 'react';
import Link from 'next/link';
import { AUTH_LINK_CLASS, AuthCard } from '@/components/auth/AuthCard';
import { AuthField, AuthForm, NewPasswordFields } from '@/components/auth/AuthForm';
import { useAuth } from '@/context/AuthContext';
import { loginPath } from '@/lib/auth-routes';

/** Without an invitation, only the very first account can be created. */
export function RegisterView({ invitation }: { invitation?: string }) {
  const { register } = useAuth();
  const signInHref = loginPath(invitation ? `/invite/${encodeURIComponent(invitation)}` : '/');

  return (
    <AuthCard
      title={invitation ? 'Create your account' : 'Create the first account'}
      description={
        invitation
          ? "You'll join the workspace as soon as your account is ready."
          : 'This works once, when Ordexa is new. Everyone else joins with an invitation link.'
      }
      footer={
        <p>
          Already have an account?{' '}
          <Link href={signInHref} className={AUTH_LINK_CLASS}>
            Sign in
          </Link>
        </p>
      }
    >
      <AuthForm
        fields={['name', 'email', 'password']}
        submitLabel="Create account"
        submittingLabel="Creating account…"
        onSubmit={(data) =>
          register({
            name: String(data.get('name')),
            email: String(data.get('email')),
            password: String(data.get('password')),
            password_confirmation: String(data.get('password_confirmation')),
            invitation,
          })
        }
      >
        {(errors) => (
          <>
            <AuthField label="Name" name="name" autoComplete="name" autoFocus error={errors.name} />
            <AuthField label="Email" name="email" type="email" autoComplete="email" error={errors.email} />
            <NewPasswordFields error={errors.password} />
          </>
        )}
      </AuthForm>
    </AuthCard>
  );
}
