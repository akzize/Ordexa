'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { FormMessage } from '@/components/auth/AuthCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ApiError } from '@/lib/api';
import { useT } from '@/lib/i18n';

interface ApiFormProps {
  /** The names of the fields in the form. Problems with anything else are shown above the button. */
  fields: string[];
  submitLabel: string;
  submittingLabel: string;
  submitVariant?: React.ComponentProps<typeof Button>['variant'];
  onSubmit: (data: FormData) => Promise<void>;
  /** Adds a cancel button, for forms in a dialog. */
  onCancel?: () => void;
  children: (errors: Record<string, string>) => React.ReactNode;
}

export function ApiForm({
  fields,
  submitLabel,
  submittingLabel,
  submitVariant,
  onSubmit,
  onCancel,
  children,
}: ApiFormProps) {
  const t = useT();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!error) return;
    const field = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    field?.focus();
    field?.parentElement?.scrollIntoView({ block: 'nearest' });
  }, [error]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    const data = new FormData(event.currentTarget);
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(data);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : new ApiError(0, t('Something went wrong. Try again.')));
    }
    setSubmitting(false);
  };

  const fieldErrors = error?.fieldErrors ?? {};
  const otherErrors = Object.entries(fieldErrors)
    .filter(([field]) => !fields.includes(field))
    .map(([, message]) => message);
  const message = otherErrors.join(' ') || (Object.keys(fieldErrors).length === 0 ? error?.message : null);

  return (
    <form ref={formRef} onSubmit={handleSubmit} aria-busy={submitting} className="flex min-w-0 flex-col gap-4 density-gap">
      {children(fieldErrors)}
      {message && <FormMessage tone="error">{message}</FormMessage>}
      <div className={onCancel ? 'flex flex-wrap justify-end gap-2 border-t border-border pt-4' : 'flex flex-col'}>
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            {t('Cancel')}
          </Button>
        )}
        <Button
          type="submit"
          variant={submitVariant}
          size={onCancel ? 'default' : 'lg'}
          disabled={submitting}
          aria-busy={submitting}
        >
          {submitting && <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />}
          {submitting ? submittingLabel : submitLabel}
        </Button>
      </div>
    </form>
  );
}

export interface FieldDescription {
  label: string;
  error?: string;
  hint?: string;
  /** Keeps the label for screen readers only, where the placeholder and the place say enough. */
  hideLabel?: boolean;
}

type FieldAttributes = {
  id: string;
  'aria-invalid': boolean;
  'aria-describedby'?: string;
};

export function ApiFieldLayout({ label, error, hint, hideLabel, children }: FieldDescription & {
  children: (attributes: FieldAttributes) => React.ReactNode;
}) {
  const id = useId();
  const note = error || hint;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'font-label text-label-md'}>
        {label}
      </label>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': note ? `${id}-note` : undefined })}
      {note && (
        <p
          id={`${id}-note`}
          role={error ? 'alert' : undefined}
          className={`font-body text-body-sm ${error ? 'text-destructive' : 'text-muted-foreground'}`}
        >
          {note}
        </p>
      )}
    </div>
  );
}

export function ApiField({ label, error, hint, hideLabel, ...props }: FieldDescription & React.ComponentProps<typeof Input>) {
  return (
    <ApiFieldLayout label={label} error={error} hint={hint} hideLabel={hideLabel}>
      {(attributes) => <Input required {...attributes} {...props} />}
    </ApiFieldLayout>
  );
}

/** The two password fields used when choosing a new password. */
export function NewPasswordFields({ error }: { error?: string }) {
  const t = useT();

  return (
    <>
      <ApiField
        label={t('Password')}
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={8}
        hint={t('At least 8 characters.')}
        error={error}
      />
      <ApiField
        label={t('Repeat password')}
        name="password_confirmation"
        type="password"
        autoComplete="new-password"
      />
    </>
  );
}
