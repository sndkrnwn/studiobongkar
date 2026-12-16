import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { TRANSLATIONS, SUPPORTED_LANGS } from './translations';

const LANG_STORAGE_KEY = 'sb_preferred_lang';

const LanguageContext = createContext(null);

function resolveInitialLanguage() {
  try {
    const params = new URLSearchParams(window.location.search);
    const urlLang = (params.get('lang') || '').toLowerCase();
    if (urlLang === 'id' || urlLang === 'en') {
      return urlLang;
    }

    const stored = localStorage.getItem(LANG_STORAGE_KEY);
    if (stored === 'id' || stored === 'en') {
      return stored;
    }

    const browserLang = (navigator.language || '').toLowerCase();
    if (browserLang.startsWith('id') || browserLang.startsWith('ms')) {
      return 'id';
    }
    if (browserLang.startsWith('en')) {
      return 'en';
    }
  } catch {
    // Fallback safely
  }
  return 'id';
}

function getNestedValue(obj, path) {
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(resolveInitialLanguage);

  const setLang = useCallback((nextLang) => {
    if (nextLang !== 'id' && nextLang !== 'en') return;
    setLangState(nextLang);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, nextLang);
      const url = new URL(window.location.href);
      url.searchParams.set('lang', nextLang);
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignore storage / history errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const t = useCallback(
    (key, vars = {}) => {
      const template =
        getNestedValue(TRANSLATIONS[lang], key) ??
        getNestedValue(TRANSLATIONS.id, key) ??
        key;

      if (typeof template !== 'string') return template;

      return template.replace(/\{(\w+)\}/g, (_, token) =>
        vars[token] !== undefined && vars[token] !== null ? String(vars[token]) : `{${token}}`
      );
    },
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, supportedLangs: SUPPORTED_LANGS }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
