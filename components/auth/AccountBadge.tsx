'use client';

import React, { useState } from 'react';
import { LogOut } from 'lucide-react';
import { PersonAvatar } from '@/components/Avatar';
import { useAuth } from '@/context/AuthContext';
import { useOrdexa } from '@/context/OrdexaContext';
import { useT } from '@/lib/i18n';

/** The signed-in person, with a button to sign out. */
export function AccountBadge({
  collapsed = false,
  nameClassName = 'flex',
}: {
  collapsed?: boolean;
  nameClassName?: string;
}) {
  const t = useT();
  const { user, logout } = useAuth();
  const { showToast } = useOrdexa();
  const [signingOut, setSigningOut] = useState(false);

  if (!user) return null;

  const signOut = async () => {
    setSigningOut(true);
    try {
      await logout();
    } catch {
      showToast(t("Couldn't sign you out. Try again."));
      setSigningOut(false);
    }
  };

  return (
    <div className={`flex items-center gap-2.5 min-w-0 ${collapsed ? 'lg:flex-col' : ''}`}>
      <PersonAvatar id={String(user.id)} name={user.name} size="lg" />
      {!collapsed && (
        <div className={`${nameClassName} flex-col min-w-0 flex-1`}>
          <span className="font-label text-label-md truncate">{user.name}</span>
          <span className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted truncate">
            {user.email}
          </span>
        </div>
      )}
      <button
        type="button"
        onClick={signOut}
        disabled={signingOut}
        aria-label={t('Sign out')}
        title={t('Sign out')}
        className="w-8 h-8 rounded-lg inline-flex items-center justify-center shrink-0 text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface-container dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors disabled:opacity-50"
      >
        <LogOut className="w-4 h-4" />
      </button>
    </div>
  );
}
