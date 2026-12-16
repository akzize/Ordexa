'use client';

import React from 'react';
import { ApiFieldLayout, type FieldDescription } from '@/components/ApiForm';
import { DatePicker } from '@/components/ui/date-picker';

export function ApiDateField({ label, error, hint, ...props }: FieldDescription & React.ComponentProps<typeof DatePicker>) {
  return (
    <ApiFieldLayout label={label} error={error} hint={hint}>
      {(attributes) => <DatePicker {...attributes} {...props} />}
    </ApiFieldLayout>
  );
}
