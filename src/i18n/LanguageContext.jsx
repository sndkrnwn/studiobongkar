import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { TRANSLATIONS, SUPPORTED_LANGS } from './translations';

const LEGACY_LANG_KEYS = ['sb_preferred_lang', 'sb_lang_v2'];

const LanguageContext = createContext(null);

function extractUrlLang() {
  try {
    const searchParams = new URLSearchParams(window.location.search);
    const fromSearch = (searchParams.get('lang') || '').toLowerCase().trim();
    if (fromSearch === 'id' || fromSearch === 'en') {
      return fromSearch;
    }

    // Also handle URLs where query param appears after hash (e.g. /#top?lang=en)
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

/**
 * Default language is ALWAYS Bahasa Indonesia ('id').
 * English ('en') is only active when explicitly requested via `?lang=en` or clicked by the user.
 */
function resolveInitialLanguage() {
  try {
    // Clear any stale language preference saved by earlier builds
    LEGACY_LANG_KEYS.forEach((key) => localStorage.removeItem(key));
  } catch {
    // Ignore storage errors
  }

  const urlLang = extractUrlLang();
  return urlLang === 'en' ? 'en' : 'id';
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
      const url = new URL(window.location.href);
      if (normalized === 'en') {
        url.searchParams.set('lang', 'en');
      } else {
        url.searchParams.delete('lang');
      }
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignore history errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // Keep state synced if URL query changes via back/forward or hash navigation
  useEffect(() => {
    const handleLocationChange = () => {
      const urlLang = extractUrlLang();
      const target = urlLang === 'en' ? 'en' : 'id';
      if (target !== lang) {
        setLangState(target);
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
