import { useEffect, useState } from 'react';
import type { SectionId, ThemeMode } from '../types';
import { THEME_STORAGE_KEY } from '../store/editorSlice';
import { useAppSelector } from './useAppDispatch';

export type ResolvedTheme = 'light' | 'dark';

function prefersDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/** Resolve `system` against the OS setting and keep it live while selected. */
export function useResolvedTheme(): ResolvedTheme {
  const mode = useAppSelector((s) => s.editor.theme);
  const [systemDark, setSystemDark] = useState(prefersDark);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    query.addEventListener('change', onChange);
    setSystemDark(query.matches);
    return () => query.removeEventListener('change', onChange);
  }, []);

  if (mode === 'system') return systemDark ? 'dark' : 'light';
  return mode;
}

/** Apply the resolved theme to the document and persist the user's choice. */
export function useThemeSync(): ResolvedTheme {
  const mode = useAppSelector((s) => s.editor.theme);
  const resolved = useResolvedTheme();

  useEffect(() => {
    document.documentElement.dataset.theme = resolved;
    document.documentElement.style.colorScheme = resolved;
  }, [resolved]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(THEME_STORAGE_KEY, mode satisfies ThemeMode);
  }, [mode]);

  return resolved;
}

export interface CanvasPalette {
  backdrop: string;
  grid: string;
  gridStrong: string;
  gridOpacity: number;
  rulerLine: string;
  rulerText: string;
  bandFill: string;
  bandText: string;
  breakLine: string;
  breakBadge: string;
  guide: string;
  pageShadow: string;
  overlayText: string;
}

export const CANVAS_PALETTES: Record<ResolvedTheme, CanvasPalette> = {
  light: {
    backdrop: '#e8ecf1',
    grid: '#f3f4f6',
    gridStrong: '#e5e7eb',
    gridOpacity: 1,
    rulerLine: '#94a3b8',
    rulerText: '#64748b',
    bandFill: 'rgba(15,118,110,0.06)',
    bandText: '#0f766e',
    breakLine: '#0f766e',
    breakBadge: '#ccfbf1',
    guide: '#f43f5e',
    pageShadow: 'rgba(0,0,0,0.08)',
    overlayText: '#334155',
  },
  dark: {
    backdrop: '#0d141d',
    // Grid stays exactly like light mode — only the backdrop is themed.
    grid: '#f3f4f6',
    gridStrong: '#e5e7eb',
    gridOpacity: 1,
    rulerLine: '#5b6b80',
    rulerText: '#a9b8ca',
    bandFill: 'rgba(45,212,191,0.06)',
    bandText: '#5eead4',
    breakLine: '#5eead4',
    breakBadge: '#115e59',
    guide: '#fb7185',
    pageShadow: 'rgba(0,0,0,0.55)',
    overlayText: '#e2e8f0',
  },
};

export function useCanvasPalette(): CanvasPalette {
  return CANVAS_PALETTES[useResolvedTheme()];
}

/** Brighter section accents for dark chrome; light theme keeps template colours. */
export const DARK_SECTION_ACCENTS: Record<SectionId, string> = {
  page: '#5eead4',
  start: '#93c5fd',
  table: '#c4b5fd',
  bottom: '#fdba74',
};

export function getSectionAccent(
  id: SectionId,
  color: string,
  resolved: ResolvedTheme,
): string {
  return resolved === 'dark' ? DARK_SECTION_ACCENTS[id] : color;
}
