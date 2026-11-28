/**
 * Bill template model — four configurable sections
 *
 * PAGE   → every printed page (running header, footer, watermark)
 * START  → once at the beginning (logo, parties, invoice meta)
 * TABLE  → items bill; rows flow to next pages; header can repeat
 * BOTTOM → after ALL rows (totals, signature, payment)
 *
 * These are element tags, not containers: elements keep absolute geometry on a
 * single design page, while the section config controls flow and export.
 */

import type {
  EditorElement,
  SectionConfig,
  SectionContinuationOptions,
  SectionId,
  SafeAreaSettings,
} from '../types';

export type { SectionId } from '../types';

/** Body sections can be reordered; page chrome is always first. */
export const BODY_SECTION_IDS: SectionId[] = ['start', 'table', 'bottom'];

export const DEFAULT_CONTINUATION: SectionContinuationOptions = {
  enabled: true,
  repeatHeader: true,
  topReserve: 40,
  bottomReserve: 40,
};

/** Default body inset — data never runs into the header/footer or page edges. */
export const DEFAULT_SAFE_AREA: SafeAreaSettings = {
  top: 16,
  right: 16,
  bottom: 16,
  left: 16,
};

export function createDefaultSections(): SectionConfig[] {
  return [
    {
      id: 'page',
      label: 'Page',
      shortLabel: 'Page',
      description: 'Repeating chrome — running header, footer, watermark',
      order: 0,
      enabled: true,
      printRule: 'everyPage',
      repeats: true,
      accent: '#0f766e',
      continuation: { ...DEFAULT_CONTINUATION },
    },
    {
      id: 'start',
      label: 'Start',
      shortLabel: 'Start',
      description: 'Once at the top — logo, parties, document meta',
      order: 10,
      enabled: true,
      printRule: 'once',
      repeats: false,
      accent: '#2563eb',
      continuation: { ...DEFAULT_CONTINUATION },
    },
    {
      id: 'table',
      label: 'Table',
      shortLabel: 'Table',
      description: 'Items / bill lines — grows and continues on next pages',
      order: 20,
      enabled: true,
      printRule: 'flow',
      repeats: false,
      accent: '#7c3aed',
      continuation: { ...DEFAULT_CONTINUATION },
    },
    {
      id: 'bottom',
      label: 'Bottom',
      shortLabel: 'Bottom',
      description: 'After all rows — totals, signature, notes',
      order: 30,
      enabled: true,
      printRule: 'afterFlow',
      repeats: false,
      accent: '#ea580c',
      continuation: { ...DEFAULT_CONTINUATION },
    },
  ];
}

/** Kept for callers that want a fresh copy of the default registry. */
export const DOCUMENT_SECTIONS: SectionConfig[] = createDefaultSections();

export const DEFAULT_SECTION_HEIGHTS = {
  pageHeader: 56,
  pageFooter: 40,
} as const;

/** Map legacy section ids from older templates (`end` → `bottom`). */
export function normalizeSectionId(raw?: string): SectionId | undefined {
  if (!raw) return undefined;
  const map: Record<string, SectionId> = {
    page: 'page',
    start: 'start',
    table: 'table',
    bottom: 'bottom',
    // legacy
    end: 'bottom',
    firstPage: 'start',
    flowBody: 'table',
    afterFlow: 'bottom',
    pageHeader: 'page',
    pageFooter: 'page',
  };
  return map[raw];
}

export function normalizeElementSections(elements: EditorElement[]): EditorElement[] {
  return elements.map((el) => {
    const section = normalizeSectionId(el.section);
    return section && section !== el.section ? { ...el, section } : el;
  });
}

/** Normalize a persisted (possibly legacy) section registry onto current defaults. */
export function normalizeSections(raw?: unknown): SectionConfig[] {
  const defaults = createDefaultSections();
  if (!Array.isArray(raw)) return defaults;

  const saved = new Map<SectionId, Partial<SectionConfig>>();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as Partial<SectionConfig> & { id?: string };
    const id = normalizeSectionId(candidate.id);
    if (id) saved.set(id, candidate as Partial<SectionConfig>);
  }

  return defaults
    .map((def) => {
      const stored = saved.get(def.id);
      if (!stored) return def;
      const cont: Partial<SectionContinuationOptions> = stored.continuation ?? {};
      return {
        ...def,
        ...stored,
        id: def.id,
        label: typeof stored.label === 'string' ? stored.label : def.label,
        shortLabel: typeof stored.shortLabel === 'string' ? stored.shortLabel : def.shortLabel,
        description:
          typeof stored.description === 'string' ? stored.description : def.description,
        order: typeof stored.order === 'number' ? stored.order : def.order,
        enabled: typeof stored.enabled === 'boolean' ? stored.enabled : def.enabled,
        printRule: stored.printRule ?? def.printRule,
        repeats: typeof stored.repeats === 'boolean' ? stored.repeats : def.repeats,
        accent: typeof stored.accent === 'string' ? stored.accent : def.accent,
        continuation: {
          enabled: typeof cont.enabled === 'boolean' ? cont.enabled : def.continuation.enabled,
          repeatHeader:
            typeof cont.repeatHeader === 'boolean'
              ? cont.repeatHeader
              : def.continuation.repeatHeader,
          topReserve:
            typeof cont.topReserve === 'number' ? cont.topReserve : def.continuation.topReserve,
          bottomReserve:
            typeof cont.bottomReserve === 'number'
              ? cont.bottomReserve
              : def.continuation.bottomReserve,
        },
      };
    })
    .sort((a, b) => a.order - b.order);
}

export function getSectionConfig(
  sections: SectionConfig[] | undefined,
  id: SectionId,
): SectionConfig | undefined {
  return sections?.find((s) => s.id === id);
}

export function isSectionEnabled(
  sections: SectionConfig[] | undefined,
  id: SectionId,
): boolean {
  if (!sections?.length) return true;
  return getSectionConfig(sections, id)?.enabled !== false;
}

export function defaultSectionForType(type: string): SectionId {
  switch (type) {
    case 'table':
      return 'table';
    case 'header':
    case 'footer':
      return 'page';
    case 'signature':
      return 'bottom';
    case 'logo':
      return 'start';
    default:
      return 'start';
  }
}
