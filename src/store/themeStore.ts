import { create } from 'zustand';
import { parseThemePref, THEME_SETTING_KEY, type ThemePref } from '../../core/theme';

export interface ThemeStorage {
  load: () => Promise<string | null>;
  save: (value: string) => Promise<void>;
}

export interface ThemeState {
  pref: ThemePref;
  init: () => Promise<void>;
  setPref: (pref: ThemePref) => Promise<void>;
}

export function createThemeStore(storage: ThemeStorage) {
  return create<ThemeState>()((set) => ({
    pref: 'system',
    init: async () => {
      try {
        set({ pref: parseThemePref(await storage.load()) });
      } catch {
        // Settings unavailable: keep following the OS.
      }
    },
    setPref: async (pref) => {
      set({ pref });
      await storage.save(pref);
    },
  }));
}

export const useThemeStore = createThemeStore({
  load: () => window.api.getSetting(THEME_SETTING_KEY),
  save: (value) => window.api.setSetting(THEME_SETTING_KEY, value),
});
