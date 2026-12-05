import { describe, expect, it } from 'vitest';
import { createThemeStore, type ThemeStorage } from './themeStore';

function memoryStorage(initial: string | null): ThemeStorage & { saved: string[] } {
  const saved: string[] = [];
  return {
    saved,
    load: () => Promise.resolve(initial),
    save: (value) => {
      saved.push(value);
      return Promise.resolve();
    },
  };
}

describe('theme store', () => {
  it('defaults to system', () => {
    expect(createThemeStore(memoryStorage(null)).getState().pref).toBe('system');
  });

  it('restores the saved preference on init', async () => {
    const store = createThemeStore(memoryStorage('dark'));
    await store.getState().init();
    expect(store.getState().pref).toBe('dark');
  });

  it('ignores an invalid saved value', async () => {
    const store = createThemeStore(memoryStorage('purple'));
    await store.getState().init();
    expect(store.getState().pref).toBe('system');
  });

  it('keeps the default when loading fails', async () => {
    const store = createThemeStore({
      load: () => Promise.reject(new Error('db down')),
      save: () => Promise.resolve(),
    });
    await store.getState().init();
    expect(store.getState().pref).toBe('system');
  });

  it('persists every change', async () => {
    const storage = memoryStorage(null);
    const store = createThemeStore(storage);
    await store.getState().setPref('dark');
    await store.getState().setPref('light');
    expect(storage.saved).toEqual(['dark', 'light']);
    expect(store.getState().pref).toBe('light');
  });
});
