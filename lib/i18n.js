'use client';
import { useEffect, useState, useCallback } from 'react';

// BN / EN language toggle. Stored in localStorage, broadcast via a custom
// event so every component re-renders when the language changes.
// Usage: const { lang, setLang, t } = useLang();  t('Hello', 'হ্যালো')
export function getLang() {
  if (typeof window === 'undefined') return 'en';
  return localStorage.getItem('grief-lang') === 'bn' ? 'bn' : 'en';
}
export function setLangGlobal(lang) {
  localStorage.setItem('grief-lang', lang);
  window.dispatchEvent(new CustomEvent('grief-lang', { detail: lang }));
}
export function useLang() {
  const [lang, setLangState] = useState('en');
  useEffect(() => {
    setLangState(getLang());
    const on = (e) => setLangState(e.detail);
    window.addEventListener('grief-lang', on);
    return () => window.removeEventListener('grief-lang', on);
  }, []);
  const setLang = useCallback((l) => setLangGlobal(l), []);
  const t = useCallback((en, bn) => (lang === 'bn' && bn ? bn : en), [lang]);
  return { lang, setLang, t };
}
