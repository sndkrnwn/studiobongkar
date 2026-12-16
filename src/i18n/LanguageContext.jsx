import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { TRANSLATIONS, SUPPORTED_LANGS } from './translations';

const LANG_STORAGE_KEY = 'sb_lang_v2';
const LEGACY_LANG_STORAGE_KEY = 'sb_preferred_lang';

const LanguageContext = createContext(null);

function extractUrlLang() {
  try {
    const searchParams = new URLSearchParams(window.location.search);
    const fromSearch = (searchParams.get('lang') || '').toLowerCase().trim();
    if (fromSearch === 'id' || fromSearch === 'en') {
      return fromSearch;
    }

    // Also handle URLs where query param appears after hash (e.g. /#top?lang=id)
    const hash = window.location.hash || '';
    const qIdx = hash.indexOf('?');
    if (qIdx !== -1) {
      const hashParams = new URLSearchParams(hash.slice(qIdx + 1));
      const fromHash = (hashParams.get('lang') || '').toLowerCase().trim();
      if (fromHash === 'id' || fromHash === 'en') {
        return fromHash;
      }
    }
  } catch {
    // Ignore URL parsing errors
  }
  return null;
}

function resolveInitialLanguage() {
  try {
    // Clean up legacy key from older builds that auto-detected browser language
    localStorage.removeItem(LEGACY_LANG_STORAGE_KEY);

    const urlLang = extractUrlLang();
    if (urlLang) {
      localStorage.setItem(LANG_STORAGE_KEY, urlLang);
      return urlLang;
    }

    const stored = localStorage.getItem(LANG_STORAGE_KEY);
    if (stored === 'id' || stored === 'en') {
      return stored;
    }
  } catch {
    // Fallback safely to Indonesian
  }
  return 'id';
}

function getNestedValue(obj, path) {
  return path
    .split('.')
    .reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(resolveInitialLanguage);

  const setLang = useCallback((nextLang) => {
    const normalized = nextLang === 'en' ? 'en' : 'id';
    setLangState(normalized);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, normalized);
      const url = new URL(window.location.href);
      url.searchParams.set('lang', normalized);
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignore storage / history errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors
    }
  }, [lang]);

  // Keep state synced if URL query changes via back/forward or hash navigation
  useEffect(() => {
    const handleLocationChange = () => {
      const urlLang = extractUrlLang();
      if (urlLang && urlLang !== lang) {
        setLangState(urlLang);
      }
    };
    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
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
