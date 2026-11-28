import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { current, isDraft } from 'immer';
import type {
  BackgroundSettings,
  DemoLength,
  EditorElement,
  EditorSnapshot,
  GuideLine,
  LeftPanelTab,
  PageSettings,
  PaperSize,
  SafeAreaSettings,
  SectionConfig,
  SectionContinuationOptions,
  SectionId,
  ThemeMode,
} from '../types';
import {
  createDefaultSections,
  DEFAULT_SAFE_AREA,
  normalizeElementSections,
  normalizeSectionId,
  normalizeSections,
} from '../architecture/sections';
import { PAPER_SIZES } from '../utils/pageSizes';
import {
  cloneElements,
  createElementFromType,
  createId,
  normalizeAutoHeight,
} from '../utils/elements';
import pdfTemplate from '../data/pdf-template.json';
import pageSettingsData from '../data/page-settings.json';

const MAX_HISTORY = 50;
export const THEME_STORAGE_KEY = 'template-editor:theme';

function readInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'system';
  const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
  return saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'system';
}

/** Clone plain data out of Immer drafts (structuredClone cannot clone proxies). */
function deepClone<T>(value: T): T {
  const plain = isDraft(value) ? current(value as object) : value;
  return JSON.parse(JSON.stringify(plain)) as T;
}

function snapshotFrom(state: {
  elements: EditorElement[];
  background: BackgroundSettings;
  page: PageSettings;
  sections: SectionConfig[];
}): EditorSnapshot {
  return {
    elements: deepClone(state.elements),
    background: deepClone(state.background),
    page: deepClone(state.page),
    sections: deepClone(state.sections),
  };
}

export interface EditorState {
  page: PageSettings;
  background: BackgroundSettings;
  elements: EditorElement[];
  /** Configurable four-section registry (page / start / table / bottom). */
  sections: SectionConfig[];
  selection: string[];
  clipboard: EditorElement[];
  history: EditorSnapshot[];
  future: EditorSnapshot[];
  zoom: number;
  pan: { x: number; y: number };
  leftPanel: LeftPanelTab;
  activeSection: SectionId;
  /** Section focus dims other sections; off by default so colours stay true. */
  focusMode: boolean;
  guides: GuideLine[];
  previewMode: boolean;
  generatedHtml: string;
  /** Editor UI theme only — never exported into the template. */
  theme: ThemeMode;
  /** Dummy-data preview length; `null` means no dummy data. */
  demoMode: DemoLength | null;
}

const initialPage: PageSettings = {
  paperSize: pageSettingsData.paperSize as PaperSize,
  width: pageSettingsData.width,
  height: pageSettingsData.height,
  unit: pageSettingsData.unit as PageSettings['unit'],
  orientation: pageSettingsData.orientation as PageSettings['orientation'],
  margin: pageSettingsData.margin,
  safeArea: { ...DEFAULT_SAFE_AREA },
  showGrid: pageSettingsData.showGrid,
  showRulers: pageSettingsData.showRulers,
  snapToGrid: pageSettingsData.snapToGrid,
  snapToObjects: pageSettingsData.snapToObjects,
  gridSize: pageSettingsData.gridSize,
};

const initialState: EditorState = {
  page: initialPage,
  background: pdfTemplate.background as BackgroundSettings,
  elements: normalizeAutoHeight(normalizeElementSections(pdfTemplate.elements as EditorElement[])),
  sections: createDefaultSections(),
  selection: [],
  clipboard: [],
  history: [],
  future: [],
  zoom: 0.75,
  pan: { x: 0, y: 0 },
  leftPanel: 'sections',
  activeSection: 'start',
  focusMode: false,
  guides: [],
  previewMode: false,
  generatedHtml: '',
  theme: readInitialTheme(),
  demoMode: null,
};

function pushHistory(state: EditorState) {
  state.history.push(snapshotFrom(state));
  if (state.history.length > MAX_HISTORY) state.history.shift();
  state.future = [];
}

/** Keep legacy table flags in sync so older JSON consumers still see the option. */
function mirrorContinuationToTables(state: EditorState, options: SectionContinuationOptions) {
  for (const el of state.elements) {
    if (el.type !== 'table') continue;
    el.paginate = options.enabled;
    el.repeatHeader = options.repeatHeader;
    el.paginationTopReserve = options.topReserve;
    el.paginationBottomReserve = options.bottomReserve;
  }
}

function continuationFromTable(elements: EditorElement[]): Partial<SectionContinuationOptions> {
  const table = elements.find((e) => e.type === 'table');
  if (!table) return {};
  return {
    enabled: table.paginate ?? true,
    repeatHeader: table.repeatHeader ?? true,
    topReserve: table.paginationTopReserve ?? 40,
    bottomReserve: table.paginationBottomReserve ?? 40,
  };
}

const editorSlice = createSlice({
  name: 'editor',
  initialState,
  reducers: {
    setLeftPanel(state, action: PayloadAction<LeftPanelTab>) {
      state.leftPanel = action.payload;
    },
    setActiveSection(state, action: PayloadAction<SectionId>) {
      state.activeSection = action.payload;
      state.focusMode = true;
    },
    setFocusMode(state, action: PayloadAction<boolean>) {
      state.focusMode = action.payload;
    },
    setTheme(state, action: PayloadAction<ThemeMode>) {
      state.theme = action.payload;
    },
    setDemoMode(state, action: PayloadAction<DemoLength | null>) {
      state.demoMode = action.payload;
      // Dummy data is a whole-template preview — never dim sections while it is on.
      if (action.payload) state.focusMode = false;
    },
    updateSection(
      state,
      action: PayloadAction<{ id: SectionId; changes: Partial<SectionConfig> }>,
    ) {
      const section = state.sections.find((s) => s.id === action.payload.id);
      if (!section) return;
      pushHistory(state);
      Object.assign(section, action.payload.changes, { id: section.id });
    },
    toggleSection(state, action: PayloadAction<SectionId>) {
      const section = state.sections.find((s) => s.id === action.payload);
      if (!section) return;
      pushHistory(state);
      section.enabled = !section.enabled;
    },
    reorderSections(state, action: PayloadAction<SectionId[]>) {
      pushHistory(state);
      const rank = new Map(action.payload.map((id, i) => [id, i]));
      for (const section of state.sections) {
        if (section.id !== 'page') {
          section.order = 10 * ((rank.get(section.id) ?? 0) + 1);
        }
      }
      state.sections.sort((a, b) => a.order - b.order);
    },
    setContinuationOption(
      state,
      action: PayloadAction<Partial<SectionContinuationOptions>>,
    ) {
      const table = state.sections.find((s) => s.id === 'table');
      if (!table) return;
      pushHistory(state);
      Object.assign(table.continuation, action.payload);
      mirrorContinuationToTables(state, table.continuation);
    },
    moveElementsToSection(
      state,
      action: PayloadAction<{ ids: string[]; section: SectionId }>,
    ) {
      if (!action.payload.ids.length) return;
      pushHistory(state);
      for (const el of state.elements) {
        if (action.payload.ids.includes(el.id)) {
          el.section = normalizeSectionId(action.payload.section) ?? action.payload.section;
        }
      }
    },
    setZoom(state, action: PayloadAction<number>) {
      state.zoom = Math.min(3, Math.max(0.25, action.payload));
    },
    setPan(state, action: PayloadAction<{ x: number; y: number }>) {
      state.pan = action.payload;
    },
    setGuides(state, action: PayloadAction<GuideLine[]>) {
      state.guides = action.payload;
    },
    setPreviewMode(state, action: PayloadAction<boolean>) {
      state.previewMode = action.payload;
    },
    setGeneratedHtml(state, action: PayloadAction<string>) {
      state.generatedHtml = action.payload;
    },
    updatePageSettings(state, action: PayloadAction<Partial<PageSettings>>) {
      pushHistory(state);
      Object.assign(state.page, action.payload);
    },
    setSafeArea(state, action: PayloadAction<Partial<SafeAreaSettings>>) {
      pushHistory(state);
      Object.assign(state.page.safeArea, action.payload);
    },
    setPaperSize(state, action: PayloadAction<PaperSize>) {
      pushHistory(state);
      const size = PAPER_SIZES[action.payload];
      state.page.paperSize = action.payload;
      if (action.payload !== 'Custom') {
        if (state.page.orientation === 'landscape') {
          state.page.width = size.height;
          state.page.height = size.width;
        } else {
          state.page.width = size.width;
          state.page.height = size.height;
        }
      }
    },
    setOrientation(state, action: PayloadAction<'portrait' | 'landscape'>) {
      pushHistory(state);
      const prev = state.page.orientation;
      state.page.orientation = action.payload;
      if (prev !== action.payload) {
        const w = state.page.width;
        state.page.width = state.page.height;
        state.page.height = w;
      }
    },
    updateBackground(state, action: PayloadAction<Partial<BackgroundSettings>>) {
      pushHistory(state);
      Object.assign(state.background, action.payload);
    },
    addElement(state, action: PayloadAction<EditorElement>) {
      pushHistory(state);
      const maxZ = state.elements.reduce((m, e) => Math.max(m, e.zIndex), 0);
      const el = { ...action.payload, zIndex: maxZ + 1 };
      state.elements.push(el);
      state.selection = [el.id];
    },
    addElementOfType(
      state,
      action: PayloadAction<{ type: EditorElement['type']; overrides?: Partial<EditorElement> }>,
    ) {
      pushHistory(state);
      const maxZ = state.elements.reduce((m, e) => Math.max(m, e.zIndex), 0);
      const section = action.payload.overrides?.section ?? state.activeSection;
      const el = createElementFromType(action.payload.type, {
        ...action.payload.overrides,
        section,
        zIndex: maxZ + 1,
      });
      // Place new items into a sensible Y for the active section band
      if (!action.payload.overrides?.y) {
        if (section === 'page') {
          el.y = el.type === 'footer' ? state.page.height - 40 : 12;
        } else if (section === 'bottom') {
          const table = state.elements.find((e) => e.type === 'table');
          el.y = table ? table.y + table.height + 24 : 480;
        } else if (section === 'table' && el.type === 'table') {
          el.y = 280;
        } else if (section === 'start') {
          el.y = 64;
        }
      }
      state.elements.push(el);
      state.selection = [el.id];
    },
    updateElement(
      state,
      action: PayloadAction<{ id: string; changes: Partial<EditorElement>; skipHistory?: boolean }>,
    ) {
      const { id, changes, skipHistory } = action.payload;
      const idx = state.elements.findIndex((e) => e.id === id);
      if (idx === -1) return;
      if (!skipHistory) pushHistory(state);
      const el = state.elements[idx];
      state.elements[idx] = {
        ...el,
        ...changes,
        styles: changes.styles ? { ...el.styles, ...changes.styles } : el.styles,
      };
    },
    updateElementsBatch(
      state,
      action: PayloadAction<{ updates: { id: string; changes: Partial<EditorElement> }[]; skipHistory?: boolean }>,
    ) {
      if (!action.payload.skipHistory) pushHistory(state);
      for (const { id, changes } of action.payload.updates) {
        const idx = state.elements.findIndex((e) => e.id === id);
        if (idx === -1) continue;
        const el = state.elements[idx];
        state.elements[idx] = {
          ...el,
          ...changes,
          styles: changes.styles ? { ...el.styles, ...changes.styles } : el.styles,
        };
      }
    },
    deleteSelected(state) {
      if (!state.selection.length) return;
      const locked = state.elements.filter((e) => state.selection.includes(e.id) && e.locked);
      if (locked.length === state.selection.length) return;
      pushHistory(state);
      state.elements = state.elements.filter(
        (e) => !state.selection.includes(e.id) || e.locked,
      );
      state.selection = [];
    },
    setSelection(state, action: PayloadAction<string[]>) {
      state.selection = action.payload;
    },
    toggleSelection(state, action: PayloadAction<string>) {
      const id = action.payload;
      if (state.selection.includes(id)) {
        state.selection = state.selection.filter((s) => s !== id);
      } else {
        state.selection.push(id);
      }
    },
    clearSelection(state) {
      state.selection = [];
    },
    duplicateSelected(state) {
      const selected = state.elements.filter((e) => state.selection.includes(e.id));
      if (!selected.length) return;
      pushHistory(state);
      const maxZ = state.elements.reduce((m, e) => Math.max(m, e.zIndex), 0);
      const clones = cloneElements(selected).map((el, i) => ({
        ...el,
        zIndex: maxZ + 1 + i,
      }));
      state.elements.push(...clones);
      state.selection = clones.map((c) => c.id);
    },
    copySelected(state) {
      const selected = state.elements.filter((e) => state.selection.includes(e.id));
      state.clipboard = deepClone(selected);
    },
    pasteClipboard(state) {
      if (!state.clipboard.length) return;
      pushHistory(state);
      const maxZ = state.elements.reduce((m, e) => Math.max(m, e.zIndex), 0);
      const clones = cloneElements(state.clipboard).map((el, i) => ({
        ...el,
        id: createId(),
        zIndex: maxZ + 1 + i,
      }));
      state.elements.push(...clones);
      state.selection = clones.map((c) => c.id);
    },
    lockSelected(state) {
      if (!state.selection.length) return;
      pushHistory(state);
      for (const el of state.elements) {
        if (state.selection.includes(el.id)) el.locked = true;
      }
    },
    unlockSelected(state) {
      if (!state.selection.length) return;
      pushHistory(state);
      for (const el of state.elements) {
        if (state.selection.includes(el.id)) el.locked = false;
      }
    },
    bringForward(state) {
      if (state.selection.length !== 1) return;
      const id = state.selection[0];
      const sorted = [...state.elements].sort((a, b) => a.zIndex - b.zIndex);
      const idx = sorted.findIndex((e) => e.id === id);
      if (idx === -1 || idx === sorted.length - 1) return;
      pushHistory(state);
      const current = sorted[idx];
      const next = sorted[idx + 1];
      const tmp = current.zIndex;
      const a = state.elements.find((e) => e.id === current.id)!;
      const b = state.elements.find((e) => e.id === next.id)!;
      a.zIndex = next.zIndex;
      b.zIndex = tmp;
    },
    sendBackward(state) {
      if (state.selection.length !== 1) return;
      const id = state.selection[0];
      const sorted = [...state.elements].sort((a, b) => a.zIndex - b.zIndex);
      const idx = sorted.findIndex((e) => e.id === id);
      if (idx <= 0) return;
      pushHistory(state);
      const current = sorted[idx];
      const prev = sorted[idx - 1];
      const tmp = current.zIndex;
      const a = state.elements.find((e) => e.id === current.id)!;
      const b = state.elements.find((e) => e.id === prev.id)!;
      a.zIndex = prev.zIndex;
      b.zIndex = tmp;
    },
    bringToFront(state) {
      if (state.selection.length !== 1) return;
      pushHistory(state);
      const maxZ = state.elements.reduce((m, e) => Math.max(m, e.zIndex), 0);
      const el = state.elements.find((e) => e.id === state.selection[0]);
      if (el) el.zIndex = maxZ + 1;
    },
    sendToBack(state) {
      if (state.selection.length !== 1) return;
      pushHistory(state);
      const minZ = state.elements.reduce((m, e) => Math.min(m, e.zIndex), Infinity);
      const el = state.elements.find((e) => e.id === state.selection[0]);
      if (el) el.zIndex = minZ - 1;
    },
    reorderLayer(state, action: PayloadAction<{ id: string; direction: 'up' | 'down' }>) {
      state.selection = [action.payload.id];
      if (action.payload.direction === 'up') {
        editorSlice.caseReducers.bringForward(state);
      } else {
        editorSlice.caseReducers.sendBackward(state);
      }
    },
    toggleVisibility(state, action: PayloadAction<string>) {
      pushHistory(state);
      const el = state.elements.find((e) => e.id === action.payload);
      if (el) el.visible = !el.visible;
    },
    toggleLock(state, action: PayloadAction<string>) {
      pushHistory(state);
      const el = state.elements.find((e) => e.id === action.payload);
      if (el) el.locked = !el.locked;
    },
    undo(state) {
      if (!state.history.length) return;
      const current = snapshotFrom(state);
      const prev = state.history.pop()!;
      state.future.push(current);
      state.elements = prev.elements;
      state.background = prev.background;
      state.page = prev.page;
      state.sections = prev.sections;
      state.selection = [];
    },
    redo(state) {
      if (!state.future.length) return;
      const current = snapshotFrom(state);
      const next = state.future.pop()!;
      state.history.push(current);
      state.elements = next.elements;
      state.background = next.background;
      state.page = next.page;
      state.sections = next.sections;
      state.selection = [];
    },
    loadTemplate(
      state,
      action: PayloadAction<{
        elements: EditorElement[];
        background: BackgroundSettings;
        page?: Partial<PageSettings>;
        sections?: SectionConfig[];
      }>,
    ) {
      pushHistory(state);
      state.elements = normalizeAutoHeight(normalizeElementSections(action.payload.elements));
      state.background = action.payload.background;
      state.sections = normalizeSections(action.payload.sections);
      if (!action.payload.sections) {
        // Legacy template: take continuation settings from the first table.
        const tableSection = state.sections.find((s) => s.id === 'table');
        if (tableSection) {
          Object.assign(tableSection.continuation, continuationFromTable(state.elements));
        }
      }
      if (action.payload.page) Object.assign(state.page, action.payload.page);
      // Legacy templates have no safe area; always provide a complete one.
      state.page.safeArea = {
        ...DEFAULT_SAFE_AREA,
        ...(action.payload.page?.safeArea ?? {}),
      };
      state.selection = [];
    },
    saveSnapshot(state) {
      // no-op marker — callers export JSON/HTML from current state
      void state;
    },
  },
});

export const {
  setLeftPanel,
  setActiveSection,
  setFocusMode,
  setTheme,
  setDemoMode,
  updateSection,
  toggleSection,
  reorderSections,
  setContinuationOption,
  moveElementsToSection,
  setZoom,
  setPan,
  setGuides,
  setPreviewMode,
  setGeneratedHtml,
  updatePageSettings,
  setSafeArea,
  setPaperSize,
  setOrientation,
  updateBackground,
  addElement,
  addElementOfType,
  updateElement,
  updateElementsBatch,
  deleteSelected,
  setSelection,
  toggleSelection,
  clearSelection,
  duplicateSelected,
  copySelected,
  pasteClipboard,
  lockSelected,
  unlockSelected,
  bringForward,
  sendBackward,
  bringToFront,
  sendToBack,
  reorderLayer,
  toggleVisibility,
  toggleLock,
  undo,
  redo,
  loadTemplate,
} = editorSlice.actions;

export default editorSlice.reducer;
