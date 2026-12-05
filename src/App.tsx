import { useEffect } from 'react';
import { Router } from './app/Router';
import { useApplyTheme } from './hooks/useApplyTheme';
import { useThemeStore } from './store/themeStore';

export function App() {
  useApplyTheme();
  const init = useThemeStore((s) => s.init);
  useEffect(() => {
    void init();
  }, [init]);
  return <Router />;
}
