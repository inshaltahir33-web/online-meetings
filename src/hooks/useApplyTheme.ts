import { useEffect } from 'react';
import { resolveTheme } from '../../core/theme';
import { useThemeStore } from '../store/themeStore';

/** Keeps <html data-theme> in sync with the stored preference and the OS setting. */
export function useApplyTheme(): void {
  const pref = useThemeStore((s) => s.pref);

  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      document.documentElement.dataset['theme'] = resolveTheme(pref, query.matches);
    };
    apply();
    query.addEventListener('change', apply);
    return () => query.removeEventListener('change', apply);
  }, [pref]);
}
