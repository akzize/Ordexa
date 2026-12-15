'use client';

import React from 'react';
import Link from 'next/link';
import { AUTH_LINK_CLASS, AuthCard, FormMessage } from '@/components/auth/AuthCard';
import { AuthField, AuthForm } from '@/components/auth/AuthForm';
import { Checkbox } from '@/components/ui/checkbox';
import { useAuth } from '@/context/AuthContext';

/** After signing in, AuthGate moves on to the page in `?next=`. */
export function LoginView({ passwordChanged }: { passwordChanged: boolean }) {
  const { login } = useAuth();

  return (
    <AuthCard
      title="Sign in"
      footer={
        <>
          <p>New here? Ask a workspace owner for an invitation link.</p>
          <p>
            Setting up Ordexa?{' '}
            <Link href="/register" className={AUTH_LINK_CLASS}>
              Create the first account
            </Link>
          </p>
        </>
      }
    >
      {passwordChanged && (
        <FormMessage tone="success">Password changed. Sign in with your new one.</FormMessage>
      )}
      <AuthForm
        fields={['email', 'password']}
        submitLabel="Sign in"
        submittingLabel="Signing in…"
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
            <AuthField
              label="Email"
              name="email"
              type="email"
              autoComplete="email"
              autoFocus
              error={errors.email}
            />
            <AuthField
              label="Password"
              name="password"
              type="password"
              autoComplete="current-password"
              error={errors.password}
            />
            <div className="flex items-center justify-between gap-3">
              <label className="flex items-center gap-2 font-body text-body-md cursor-pointer">
                <Checkbox name="remember" />
                Keep me signed in
              </label>
              <Link href="/forgot-password" className={`font-body text-body-md ${AUTH_LINK_CLASS}`}>
                Forgot password?
              </Link>
            </div>
          </>
        )}
      </AuthForm>
    </AuthCard>
  );
}
