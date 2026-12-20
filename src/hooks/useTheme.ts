import { useCallback, useEffect, useState } from 'react';

export type ThemeMode = 'dark' | 'light';

const STORAGE_KEY = 'cinematch:theme:v1';
let memoryTheme: ThemeMode = 'dark';

function readTheme(): ThemeMode {
  try {
    const val = window.localStorage.getItem(STORAGE_KEY);
    if (val === 'light' || val === 'dark') {
      memoryTheme = val;
      return val;
    }
    return memoryTheme;
  } catch {
    return memoryTheme;
  }
}

function writeTheme(theme: ThemeMode): void {
  memoryTheme = theme;
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // fallback in memory
  }
}

export function useTheme() {
  const [theme, setTheme] = useState<ThemeMode>(() => readTheme());

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    writeTheme(theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  return { theme, toggleTheme, setTheme };
}
