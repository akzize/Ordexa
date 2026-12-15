'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AUTH_LINK_CLASS, AuthCard } from '@/components/auth/AuthCard';
import { ApiField, ApiForm } from '@/components/ApiForm';
import { api } from '@/lib/api';

export function ForgotPasswordView() {
  const [sentTo, setSentTo] = useState<string | null>(null);

  const footer = (
    <p>
      <Link href="/login" className={AUTH_LINK_CLASS}>
        Back to sign in
      </Link>
    </p>
  );

  // The API answers the same way for unknown addresses, so don't promise an email.
  if (sentTo) {
    return (
      <AuthCard
        title="Check your email"
        description={
          <>
            If <strong className="break-words">{sentTo}</strong> has an account, we sent it a link to choose a new
            password.
          </>
        }
        footer={footer}
      />
    );
  }

  return (
    <AuthCard
      title="Forgot your password?"
      description="Enter your email and we'll send you a link to choose a new one."
      footer={footer}
    >
      <ApiForm
        fields={['email']}
        submitLabel="Send link"
        submittingLabel="Sending…"
        onSubmit={async (data) => {
          const email = String(data.get('email'));
          await api('POST', '/api/forgot-password', { email });
          setSentTo(email);
        }}
      >
        {(errors) => (
          <ApiField label="Email" name="email" type="email" autoComplete="email" autoFocus error={errors.email} />
        )}
      </ApiForm>
    </AuthCard>
  );
}
