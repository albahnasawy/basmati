import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { AppLanguage } from '../types';

const STORAGE_KEY = 'basmati_lang';

interface I18nContextValue {
  lang: AppLanguage;
  isRTL: boolean;
  dir: 'rtl' | 'ltr';
  setLang: (next: AppLanguage) => void;
  toggleLang: () => void;
  tr: (ar: string, en: string) => string;
}

const I18nContext = createContext<I18nContextValue>({
  lang: 'ar',
  isRTL: true,
  dir: 'rtl',
  setLang: () => {},
  toggleLang: () => {},
  tr: (ar) => ar,
});

function applyDocumentDirection(lang: AppLanguage) {
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.setAttribute('dir', dir);
  document.documentElement.setAttribute('lang', lang);
  document.body.dir = dir;
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<AppLanguage>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === 'en' ? 'en' : 'ar';
    } catch {
      return 'ar';
    }
  });

  useEffect(() => {
    applyDocumentDirection(lang);
  }, [lang]);

  const setLang = useCallback((next: AppLanguage) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
    applyDocumentDirection(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'ar' ? 'en' : 'ar');
  }, [lang, setLang]);

  const tr = useCallback(
    (ar: string, en: string) => (lang === 'en' ? en : ar),
    [lang]
  );

  return (
    <I18nContext.Provider
      value={{
        lang,
        isRTL: lang === 'ar',
        dir: lang === 'ar' ? 'rtl' : 'ltr',
        setLang,
        toggleLang,
        tr,
      }}
    >
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
