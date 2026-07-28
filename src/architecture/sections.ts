/**
 * Bill template model — four nested components
 *
 * START  → once at the beginning (logo, parties, invoice meta)
 * TABLE  → items bill; rows flow to next pages; header can repeat
 * END    → after ALL rows (totals, signature, payment)
 * PAGE   → every page (footer, watermark, running header)
 */

export type SectionId = 'start' | 'table' | 'end' | 'page';

export interface SectionDefinition {
  id: SectionId;
  label: string;
  shortLabel: string;
  description: string;
  /** Repeats on every printed page */
  repeats: boolean;
}

export const DOCUMENT_SECTIONS: SectionDefinition[] = [
  {
    id: 'page',
    label: 'Page',
    shortLabel: 'Page',
    description: 'Same on every page — footer, watermark, running title',
    repeats: true,
  },
  {
    id: 'start',
    label: 'Start',
    shortLabel: 'Start',
    description: 'Bill start (page 1) — logo, from/to, document number',
    repeats: false,
  },
  {
    id: 'table',
    label: 'Table',
    shortLabel: 'Table',
    description: 'Items / bill lines — grows and continues on next pages',
    repeats: false,
  },
  {
    id: 'end',
    label: 'End',
    shortLabel: 'End',
    description: 'Bill end — totals, signature, notes (after all rows)',
    repeats: false,
  },
];

export const DEFAULT_SECTION_HEIGHTS = {
  pageHeader: 56,
  pageFooter: 40,
} as const;

/** Map legacy section ids from older templates */
export function normalizeSectionId(raw?: string): SectionId | undefined {
  if (!raw) return undefined;
  const map: Record<string, SectionId> = {
    start: 'start',
    table: 'table',
    end: 'end',
    page: 'page',
    // legacy
    firstPage: 'start',
    flowBody: 'table',
    afterFlow: 'end',
    pageHeader: 'page',
    pageFooter: 'page',
  };
  return map[raw];
}

export function defaultSectionForType(type: string): SectionId {
  switch (type) {
    case 'table':
      return 'table';
    case 'header':
    case 'footer':
      return 'page';
    case 'signature':
      return 'end';
    case 'logo':
      return 'start';
    default:
      return 'start';
  }
}
