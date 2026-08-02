import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { current, isDraft } from 'immer';
import type {
  BackgroundSettings,
  EditorElement,
  EditorSnapshot,
  GuideLine,
  LeftPanelTab,
  PageSettings,
  PaperSize,
  SectionId,
} from '../types';
import { PAPER_SIZES } from '../utils/pageSizes';
import { cloneElements, createElementFromType, createId } from '../utils/elements';
import pdfTemplate from '../data/pdf-template.json';
import flowTemplate from '../data/flow-template.json';
import pageSettingsData from '../data/page-settings.json';

const MAX_HISTORY = 50;

/** Clone plain data out of Immer drafts (structuredClone cannot clone proxies). */
function deepClone<T>(value: T): T {
  const plain = isDraft(value) ? current(value as object) : value;
  return JSON.parse(JSON.stringify(plain)) as T;
}

function snapshotFrom(state: {
  elements: EditorElement[];
  absoluteElements: EditorElement[];
  flowElements: EditorElement[];
  background: BackgroundSettings;
  page: PageSettings;
}): EditorSnapshot {
  return {
    elements: deepClone(state.elements),
    absoluteElements: deepClone(state.absoluteElements),
    flowElements: deepClone(state.flowElements),
    background: deepClone(state.background),
    page: deepClone(state.page),
  };
}

export interface EditorState {
  page: PageSettings;
  background: BackgroundSettings;
  elements: EditorElement[];
  absoluteElements: EditorElement[];
  flowElements: EditorElement[];
  selection: string[];
  clipboard: EditorElement[];
  history: EditorSnapshot[];
  future: EditorSnapshot[];
  absoluteHistory: EditorSnapshot[];
  absoluteFuture: EditorSnapshot[];
  flowHistory: EditorSnapshot[];
  flowFuture: EditorSnapshot[];
  zoom: number;
  pan: { x: number; y: number };
  leftPanel: LeftPanelTab;
  activeSection: SectionId;
  guides: GuideLine[];
  previewMode: boolean;
  generatedHtml: string;
  editorMode: 'absolute' | 'flow';
}

const initialPage: PageSettings = {
  paperSize: pageSettingsData.paperSize as PaperSize,
  width: pageSettingsData.width,
  height: pageSettingsData.height,
  unit: pageSettingsData.unit as PageSettings['unit'],
  orientation: pageSettingsData.orientation as PageSettings['orientation'],
  margin: pageSettingsData.margin,
  showGrid: pageSettingsData.showGrid,
  showRulers: pageSettingsData.showRulers,
  snapToGrid: pageSettingsData.snapToGrid,
  snapToObjects: pageSettingsData.snapToObjects,
  gridSize: pageSettingsData.gridSize,
};
const savedStateStr = typeof window !== 'undefined' ? localStorage.getItem('omnibill_template_state') : null;
let savedState: any = null;
try {
  if (savedStateStr) {
    savedState = JSON.parse(savedStateStr);
  }
} catch (e) {
  console.error('Error loading template state from localStorage', e);
}

const loadedMode = savedState?.editorMode ?? 'absolute';

// Self-healing migration for local storage elements from previous sessions
const savedFlowElements = savedState?.flowElements;
const hasOldAbsoluteInFlow = Array.isArray(savedFlowElements) && savedFlowElements.some((e: any) => e.id && e.id.startsWith('el-'));
const flowElementsDefault = hasOldAbsoluteInFlow || !savedFlowElements ? (flowTemplate.elements as EditorElement[]) : savedFlowElements;

const savedAbsoluteElements = savedState?.absoluteElements;
const hasOldFlowInAbsolute = Array.isArray(savedAbsoluteElements) && savedAbsoluteElements.some((e: any) => e.id && e.id.startsWith('flow-'));
const absoluteElementsDefault = hasOldFlowInAbsolute || !savedAbsoluteElements ? (pdfTemplate.elements as EditorElement[]) : savedAbsoluteElements;

const initialState: EditorState = {
  page: savedState?.page ?? initialPage,
  background: savedState?.background ?? (pdfTemplate.background as BackgroundSettings),
  elements: loadedMode === 'flow' ? flowElementsDefault : absoluteElementsDefault,
  absoluteElements: absoluteElementsDefault,
  flowElements: flowElementsDefault,
  selection: [],
  clipboard: [],
  history: [],
  future: [],
  absoluteHistory: savedState?.absoluteHistory ?? [],
  absoluteFuture: savedState?.absoluteFuture ?? [],
  flowHistory: savedState?.flowHistory ?? [],
  flowFuture: savedState?.flowFuture ?? [],
  zoom: 0.75,
  pan: { x: 0, y: 0 },
  leftPanel: 'sections',
  activeSection: 'start',
  guides: [],
  previewMode: false,
  generatedHtml: '',
  editorMode: loadedMode,
};

function pushHistory(state: EditorState) {
  const currentSnapshot = snapshotFrom(state);
  if (state.editorMode === 'absolute') {
    state.absoluteHistory.push(currentSnapshot);
    if (state.absoluteHistory.length > MAX_HISTORY) state.absoluteHistory.shift();
    state.absoluteFuture = [];
  } else {
    state.flowHistory.push(currentSnapshot);
    if (state.flowHistory.length > MAX_HISTORY) state.flowHistory.shift();
    state.flowFuture = [];
  }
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
    setEditorMode(state, action: PayloadAction<'absolute' | 'flow'>) {
      const prevMode = state.editorMode;
      const currentMode = action.payload;
      if (prevMode === currentMode) return;
      
      if (prevMode === 'absolute') {
        state.absoluteElements = deepClone(state.elements);
      } else {
        state.flowElements = deepClone(state.elements);
      }
      
      state.editorMode = currentMode;
      if (currentMode === 'absolute') {
        const hasOldFlow = state.absoluteElements.some((e) => e.id && e.id.startsWith('flow-'));
        state.elements = hasOldFlow 
          ? deepClone(pdfTemplate.elements as EditorElement[]) 
          : deepClone(state.absoluteElements);
      } else {
        const hasOldAbsolute = state.flowElements.some((e) => e.id && e.id.startsWith('el-'));
        state.elements = hasOldAbsolute 
          ? deepClone(flowTemplate.elements as EditorElement[]) 
          : deepClone(state.flowElements);
      }
      state.selection = [];
    },
    moveElementUp(state, action: PayloadAction<string>) {
      pushHistory(state);
      const targetId = action.payload;
      const el = state.elements.find((e) => e.id === targetId);
      if (!el) return;
      const section = el.section ?? 'start';
      const sectionEls = state.elements
        .filter((e) => (e.section ?? 'start') === section)
        .sort((a, b) => a.zIndex - b.zIndex);
      const idx = sectionEls.findIndex((e) => e.id === targetId);
      if (idx > 0) {
        const prevEl = sectionEls[idx - 1];
        const tempZ = el.zIndex;
        el.zIndex = prevEl.zIndex;
        prevEl.zIndex = tempZ;
        if (el.zIndex === prevEl.zIndex) {
          el.zIndex = tempZ - 1;
        }
      }
    },
    moveElementDown(state, action: PayloadAction<string>) {
      pushHistory(state);
      const targetId = action.payload;
      const el = state.elements.find((e) => e.id === targetId);
      if (!el) return;
      const section = el.section ?? 'start';
      const sectionEls = state.elements
        .filter((e) => (e.section ?? 'start') === section)
        .sort((a, b) => a.zIndex - b.zIndex);
      const idx = sectionEls.findIndex((e) => e.id === targetId);
      if (idx !== -1 && idx < sectionEls.length - 1) {
        const nextEl = sectionEls[idx + 1];
        const tempZ = el.zIndex;
        el.zIndex = nextEl.zIndex;
        nextEl.zIndex = tempZ;
        if (el.zIndex === nextEl.zIndex) {
          el.zIndex = tempZ + 1;
        }
      }
    },
    updatePageSettings(state, action: PayloadAction<Partial<PageSettings>>) {
      pushHistory(state);
      Object.assign(state.page, action.payload);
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
        } else if (section === 'end') {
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
      if (state.editorMode === 'absolute') {
        if (!state.absoluteHistory.length) return;
        const current = snapshotFrom(state);
        const prev = state.absoluteHistory.pop()!;
        state.absoluteFuture.push(current);
        state.elements = prev.elements;
        state.absoluteElements = prev.absoluteElements;
        state.background = prev.background;
        state.page = prev.page;
      } else {
        if (!state.flowHistory.length) return;
        const current = snapshotFrom(state);
        const prev = state.flowHistory.pop()!;
        state.flowFuture.push(current);
        state.elements = prev.elements;
        state.flowElements = prev.flowElements;
        state.background = prev.background;
        state.page = prev.page;
      }
      state.selection = [];
    },
    redo(state) {
      if (state.editorMode === 'absolute') {
        if (!state.absoluteFuture.length) return;
        const current = snapshotFrom(state);
        const next = state.absoluteFuture.pop()!;
        state.absoluteHistory.push(current);
        state.elements = next.elements;
        state.absoluteElements = next.absoluteElements;
        state.background = next.background;
        state.page = next.page;
      } else {
        if (!state.flowFuture.length) return;
        const current = snapshotFrom(state);
        const next = state.flowFuture.pop()!;
        state.flowHistory.push(current);
        state.elements = next.elements;
        state.flowElements = next.flowElements;
        state.background = next.background;
        state.page = next.page;
      }
      state.selection = [];
    },
    loadTemplate(
      state,
      action: PayloadAction<{
        elements: EditorElement[];
        background: BackgroundSettings;
        page?: Partial<PageSettings>;
      }>,
    ) {
      pushHistory(state);
      state.elements = action.payload.elements;
      state.background = action.payload.background;
      if (action.payload.page) Object.assign(state.page, action.payload.page);
      state.selection = [];
    },
    resetTemplate(state) {
      pushHistory(state);
      state.page = deepClone(initialPage);
      state.background = deepClone(pdfTemplate.background as BackgroundSettings);
      state.absoluteElements = deepClone(pdfTemplate.elements as EditorElement[]);
      state.flowElements = deepClone(flowTemplate.elements as EditorElement[]);
      state.elements = state.editorMode === 'flow' 
        ? deepClone(flowTemplate.elements as EditorElement[])
        : deepClone(pdfTemplate.elements as EditorElement[]);
      state.selection = [];
      localStorage.removeItem('omnibill_template_state');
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
  setZoom,
  setPan,
  setGuides,
  setPreviewMode,
  setGeneratedHtml,
  updatePageSettings,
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
  resetTemplate,
  setEditorMode,
  moveElementUp,
  moveElementDown,
} = editorSlice.actions;

export default editorSlice.reducer;
