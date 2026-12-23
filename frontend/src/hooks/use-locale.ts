'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale as useNextIntlLocale } from 'next-intl';
import { locales, type Locale } from '@/i18n/config';

export function useLocale() {
  const locale = useNextIntlLocale() as Locale;
  const router = useRouter();

  const setLocale = useCallback(
    (newLocale: Locale) => {
      // Set cookie
      document.cookie = `NEXT_LOCALE=${newLocale};path=/;max-age=31536000`; // 1 year

      // Refresh the page to apply the new locale
      router.refresh();
    },
    [router]
  );

  return {
    locale,
    locales,
    setLocale,
  };
}
