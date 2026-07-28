import type { PaperSize } from '../types';

export interface PaperSizeDef {
  width: number;
  height: number;
  label: string;
}

export const PAPER_SIZES: Record<PaperSize, PaperSizeDef> = {
  A4: { width: 794, height: 1123, label: 'A4 (210 × 297 mm)' },
  A5: { width: 559, height: 794, label: 'A5 (148 × 210 mm)' },
  Letter: { width: 816, height: 1056, label: 'Letter (8.5 × 11 in)' },
  Legal: { width: 816, height: 1344, label: 'Legal (8.5 × 14 in)' },
  Thermal80: { width: 302, height: 600, label: 'Thermal 80mm' },
  Thermal58: { width: 219, height: 600, label: 'Thermal 58mm' },
  Custom: { width: 794, height: 1123, label: 'Custom' },
};

export const FONT_FAMILIES = [
  'Inter, Arial, sans-serif',
  'Georgia, serif',
  'Times New Roman, Times, serif',
  'Courier New, Courier, monospace',
  'Helvetica, Arial, sans-serif',
  'Verdana, Geneva, sans-serif',
  'Roboto, Arial, sans-serif',
];
