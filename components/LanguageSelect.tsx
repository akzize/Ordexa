'use client';

import { StyledSelect } from '@/components/ui/select';
import { LOCALE_NAMES, setLocale, useLocale, useT, type Locale } from '@/lib/i18n';

const OPTIONS = Object.entries(LOCALE_NAMES).map(([value, label]) => ({ value, label }));

export function LanguageSelect() {
  const t = useT();

  return (
    <StyledSelect
      ariaLabel={t('Language')}
      size="sm"
      value={useLocale()}
      onValueChange={(value) => setLocale(value as Locale)}
      className="w-32 shrink-0"
      options={OPTIONS}
    />
  );
}
