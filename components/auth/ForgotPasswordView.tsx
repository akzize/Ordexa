'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AUTH_LINK_CLASS, AuthCard } from '@/components/auth/AuthCard';
import { ApiField, ApiForm } from '@/components/ApiForm';
import { api } from '@/lib/api';
import { useT } from '@/lib/i18n';

export function ForgotPasswordView() {
  const t = useT();
  const [sentTo, setSentTo] = useState<string | null>(null);

  const footer = (
    <p>
      <Link href="/login" className={AUTH_LINK_CLASS}>
        {t('Back to sign in')}
      </Link>
    </p>
  );

  // The API answers the same way for unknown addresses, so don't promise an email.
  if (sentTo) {
    return (
      <AuthCard
        title={t('Check your email')}
        description={t.rich('If {email} has an account, we sent it a link to choose a new password.', {
          email: <strong className="break-words">{sentTo}</strong>,
        })}
        footer={footer}
      />
    );
  }

  return (
    <AuthCard
      title={t('Forgot your password?')}
      description={t("Enter your email and we'll send you a link to choose a new one.")}
      footer={footer}
    >
      <ApiForm
        fields={['email']}
        submitLabel={t('Send link')}
        submittingLabel={t('Sending…')}
        onSubmit={async (data) => {
          const email = String(data.get('email'));
          await api('POST', '/api/forgot-password', { email });
          setSentTo(email);
        }}
      >
        {(errors) => (
          <ApiField label={t('Email')} name="email" type="email" autoComplete="email" autoFocus error={errors.email} />
        )}
      </ApiForm>
    </AuthCard>
  );
}
