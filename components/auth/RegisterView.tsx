'use client';

import React from 'react';
import Link from 'next/link';
import { AUTH_LINK_CLASS, AuthCard } from '@/components/auth/AuthCard';
import { ApiField, ApiForm, NewPasswordFields } from '@/components/ApiForm';
import { useAuth } from '@/context/AuthContext';
import { loginPath } from '@/lib/auth-routes';
import { useT } from '@/lib/i18n';

/** Without an invitation, only the very first account can be created. */
export function RegisterView({ invitation }: { invitation?: string }) {
  const t = useT();
  const { register } = useAuth();
  const signInHref = loginPath(invitation ? `/invite/${encodeURIComponent(invitation)}` : '/');

  return (
    <AuthCard
      title={invitation ? t('Create your account') : t('Create the first account')}
      description={
        invitation
          ? t("You'll join the workspace as soon as your account is ready.")
          : t('This works once, when Ordexa is new. Everyone else joins with an invitation link.')
      }
      footer={
        <p>
          {t('Already have an account?')}{' '}
          <Link href={signInHref} className={AUTH_LINK_CLASS}>
            {t('Sign in')}
          </Link>
        </p>
      }
    >
      <ApiForm
        fields={['name', 'email', 'password']}
        submitLabel={t('Create account')}
        submittingLabel={t('Creating account…')}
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
            <ApiField label={t('Name')} name="name" autoComplete="name" autoFocus error={errors.name} />
            <ApiField label={t('Email')} name="email" type="email" autoComplete="email" error={errors.email} />
            <NewPasswordFields error={errors.password} />
          </>
        )}
      </ApiForm>
    </AuthCard>
  );
}
