'use client';

import React, { useId, useState } from 'react';
import { FormMessage } from '@/components/auth/AuthCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ApiError } from '@/lib/api';

interface ApiFormProps {
  /** The names of the fields in the form. Problems with anything else are shown above the button. */
  fields: string[];
  submitLabel: string;
  submittingLabel: string;
  onSubmit: (data: FormData) => Promise<void>;
  /** Adds a cancel button, for forms in a dialog. */
  onCancel?: () => void;
  children: (errors: Record<string, string>) => React.ReactNode;
}

export function ApiForm({ fields, submitLabel, submittingLabel, onSubmit, onCancel, children }: ApiFormProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    const data = new FormData(event.currentTarget);
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(data);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : new ApiError(0, 'Something went wrong. Try again.'));
    }
    setSubmitting(false);
  };

  const fieldErrors = error?.fieldErrors ?? {};
  const otherErrors = Object.entries(fieldErrors)
    .filter(([field]) => !fields.includes(field))
    .map(([, message]) => message);
  const message = otherErrors.join(' ') || (Object.keys(fieldErrors).length === 0 ? error?.message : null);

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {children(fieldErrors)}
      {message && <FormMessage tone="error">{message}</FormMessage>}
      <div className={onCancel ? 'flex justify-end gap-2' : 'flex flex-col'}>
        {onCancel && (
          <Button variant="outline" size="lg" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" size="lg" disabled={submitting}>
          {submitting ? submittingLabel : submitLabel}
        </Button>
      </div>
    </form>
  );
}

interface ApiFieldProps extends React.ComponentProps<typeof Input> {
  label: string;
  error?: string;
  hint?: string;
}

export function ApiField({ label, error, hint, ...props }: ApiFieldProps) {
  const id = useId();
  const note = error || hint;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-label text-label-md">
        {label}
      </label>
      <Input
        id={id}
        required
        aria-invalid={Boolean(error)}
        aria-describedby={note ? `${id}-note` : undefined}
        className={`h-10 ${error ? 'border-coral dark:border-coral' : ''}`}
        {...props}
      />
      {note && (
        <p
          id={`${id}-note`}
          role={error ? 'alert' : undefined}
          className={`font-body text-body-sm ${
            error
              ? 'text-on-coral-container dark:text-coral'
              : 'text-light-on-surface-muted dark:text-dark-on-surface-muted'
          }`}
        >
          {note}
        </p>
      )}
    </div>
  );
}

/** The two password fields used when choosing a new password. */
export function NewPasswordFields({ error }: { error?: string }) {
  return (
    <>
      <ApiField
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={8}
        hint="At least 8 characters."
        error={error}
      />
      <ApiField
        label="Repeat password"
        name="password_confirmation"
        type="password"
        autoComplete="new-password"
      />
    </>
  );
}
