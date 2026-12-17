'use client';

import React from 'react';
import { ApiForm } from '@/components/ApiForm';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useReturnFocus } from '@/hooks/use-return-focus';

export interface FormDialogProps {
  open: boolean;
  onClose: () => void;
  /** Gets the focus back when the dialog was opened by something that disappears. See useReturnFocus. */
  near?: React.RefObject<HTMLElement | null>;
}

export function FormDialog({
  open,
  onClose,
  near,
  title,
  children,
}: FormDialogProps & { title: string; children: React.ReactNode }) {
  const returnFocus = useReturnFocus(near);

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent {...returnFocus}>
        <DialogHeader>
          <DialogTitle className="pr-8 break-words">{title}</DialogTitle>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

interface ConfirmDialogProps extends FormDialogProps {
  title: string;
  /** What happens, and whether it can be undone. */
  children: React.ReactNode;
  confirmLabel: string;
  confirmingLabel: string;
  /** The dialog closes afterwards. When this throws an ApiError, it stays open and shows why. */
  onConfirm: () => Promise<void>;
}

/** Asks before something that can't be undone. */
export function ConfirmDialog({
  open,
  onClose,
  near,
  title,
  children,
  confirmLabel,
  confirmingLabel,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <FormDialog open={open} onClose={onClose} near={near} title={title}>
      <ApiForm
        fields={[]}
        submitLabel={confirmLabel}
        submittingLabel={confirmingLabel}
        submitVariant="destructive"
        onCancel={onClose}
        onSubmit={async () => {
          await onConfirm();
          onClose();
        }}
      >
        {() => <DialogDescription className="break-words">{children}</DialogDescription>}
      </ApiForm>
    </FormDialog>
  );
}
