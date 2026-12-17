'use client';

import React from 'react';
import Link from 'next/link';
import { AUTH_LINK_CLASS, AuthCard, FormMessage } from '@/components/auth/AuthCard';
import { SocialResultMessage, SocialSignIn } from '@/components/auth/SocialAuth';
import { ApiField, ApiForm } from '@/components/ApiForm';
import { Checkbox } from '@/components/ui/checkbox';
import { useAuth } from '@/context/AuthContext';
import { useT } from '@/lib/i18n';
import type { SocialResult } from '@/lib/social-auth';

/** After signing in, AuthGate moves on to the page in `?next=`. */
export function LoginView({
  passwordChanged,
  socialResult = null,
}: {
  passwordChanged: boolean;
  socialResult?: SocialResult | null;
}) {
  const t = useT();
  const { login } = useAuth();

  return (
    <AuthCard
      title={t('Sign in')}
      footer={
        <>
          <p>{t('New here? Ask a workspace owner for an invitation link.')}</p>
          <p>
            {t('Setting up Ordexa?')}{' '}
            <Link href="/register" className={AUTH_LINK_CLASS}>
              {t('Create the first account')}
            </Link>
          </p>
        </>
      }
    >
      {passwordChanged && (
        <FormMessage tone="success">{t('Password changed. Sign in with your new one.')}</FormMessage>
      )}
      <SocialResultMessage result={socialResult} />
      <ApiForm
        fields={['email', 'password']}
        submitLabel={t('Sign in')}
        submittingLabel={t('Signing in…')}
        onSubmit={(data) =>
          login({
            email: String(data.get('email')),
            password: String(data.get('password')),
            remember: data.has('remember'),
          })
        }
      >
        {(errors) => (
          <>
            <ApiField
              label={t('Email')}
              name="email"
              type="email"
              autoComplete="email"
              autoFocus
              error={errors.email}
            />
            <ApiField
              label={t('Password')}
              name="password"
              type="password"
              autoComplete="current-password"
              error={errors.password}
            />
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
              <label className="flex items-center gap-2 font-body text-body-md cursor-pointer">
                <Checkbox name="remember" />
                {t('Keep me signed in')}
              </label>
              <Link href="/forgot-password" className={`font-body text-body-md ${AUTH_LINK_CLASS}`}>
                {t('Forgot password?')}
              </Link>
            </div>
          </>
        )}
      </ApiForm>
      <SocialSignIn />
    </AuthCard>
  );
}
