import type { EditorElement } from '../types';
import type { ElementType } from '../types';
import { defaultSectionForType } from '../architecture/sections';

export function createId(prefix = 'el'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}


export interface ComponentDefinition {
  type: ElementType;
  label: string;
  icon: string;
  defaultWidth: number;
  defaultHeight: number;
  placeholder?: string;
  content?: string;
}

export const COMPONENT_DEFINITIONS: ComponentDefinition[] = [
  { type: 'logo', label: 'Logo', icon: 'Image', defaultWidth: 140, defaultHeight: 60, placeholder: '{{org.logoUrl}}' },
  { type: 'image', label: 'Image', icon: 'ImagePlus', defaultWidth: 200, defaultHeight: 150 },
  { type: 'text', label: 'Text', icon: 'Type', defaultWidth: 200, defaultHeight: 28, content: 'Text' },
  { type: 'richText', label: 'Rich Text', icon: 'AlignLeft', defaultWidth: 280, defaultHeight: 80, content: 'Rich text content' },
  { type: 'header', label: 'Header', icon: 'PanelTop', defaultWidth: 714, defaultHeight: 40, content: 'Header' },
  { type: 'footer', label: 'Footer', icon: 'PanelBottom', defaultWidth: 714, defaultHeight: 30, placeholder: '{{brandName}}' },
  { type: 'rectangle', label: 'Rectangle', icon: 'Square', defaultWidth: 160, defaultHeight: 100 },
  { type: 'circle', label: 'Circle', icon: 'Circle', defaultWidth: 100, defaultHeight: 100 },
  { type: 'line', label: 'Line', icon: 'Minus', defaultWidth: 200, defaultHeight: 2 },
  { type: 'divider', label: 'Divider', icon: 'SeparatorHorizontal', defaultWidth: 400, defaultHeight: 2 },
  { type: 'qrCode', label: 'QR Code', icon: 'QrCode', defaultWidth: 100, defaultHeight: 100, placeholder: '{{invoice.invoiceNumber}}' },
  { type: 'barcode', label: 'Barcode', icon: 'Barcode', defaultWidth: 180, defaultHeight: 60, placeholder: '{{invoice.invoiceNumber}}' },
  { type: 'table', label: 'Table', icon: 'Table', defaultWidth: 714, defaultHeight: 200, placeholder: '{{invoice.items}}' },
  { type: 'variable', label: 'Variable Placeholder', icon: 'Braces', defaultWidth: 180, defaultHeight: 24, placeholder: '{{invoice.invoiceNumber}}' },
];

export function createElementFromType(
  type: ElementType,
  overrides: Partial<EditorElement> = {},
): EditorElement {
  const def = COMPONENT_DEFINITIONS.find((c) => c.type === type);
  const width = overrides.width ?? def?.defaultWidth ?? 100;
  const height = overrides.height ?? def?.defaultHeight ?? 40;

  const base: EditorElement = {
    id: createId(),
    type,
    x: 40,
    y: 40,
    width,
    height,
    rotation: 0,
    visible: true,
    locked: false,
    zIndex: 1,
    section: overrides.section ?? defaultSectionForType(type),
    styles: { opacity: 1 },
    ...overrides,
  };

  switch (type) {
    case 'logo':
      return {
        ...base,
        mediaMode: overrides.mediaMode ?? 'handlebars',
        placeholder:
          overrides.mediaMode === 'permanent'
            ? undefined
            : (overrides.placeholder ?? '{{org.logoUrl}}'),
        label: overrides.label ?? 'LOGO',
        src: overrides.src,
        svgContent: overrides.svgContent,
        mediaType: overrides.mediaType,
        styles: {
          fill: '#f3f4f6',
          stroke: '#d1d5db',
          strokeWidth: 1,
          borderRadius: 4,
          opacity: 1,
          objectFit: 'contain',
          ...overrides.styles,
        },
      };
    case 'image':
      return {
        ...base,
        mediaMode: overrides.mediaMode ?? (overrides.src || overrides.svgContent ? 'permanent' : 'handlebars'),
        mediaType: overrides.mediaType ?? (overrides.svgContent ? 'svg' : 'image'),
        src: overrides.src ?? '',
        svgContent: overrides.svgContent,
        placeholder:
          overrides.mediaMode === 'permanent' ? undefined : overrides.placeholder,
        label: overrides.label ?? 'Image',
        styles: {
          fill: '#f9fafb',
          stroke: '#d1d5db',
          strokeWidth: 1,
          opacity: 1,
          objectFit: 'contain',
          ...overrides.styles,
        },
      };
    case 'text':
    case 'richText':
    case 'header':
      return {
        ...base,
        content: overrides.content ?? def?.content ?? 'Text',
        label: overrides.label ?? def?.label,
        styles: {
          fontFamily: 'Inter, Arial, sans-serif',
          fontSize: type === 'header' ? 18 : 14,
          fontWeight: type === 'header' ? '700' : '400',
          color: '#111827',
          align: type === 'header' ? 'center' : 'left',
          lineHeight: 1.4,
          letterSpacing: 0,
          opacity: 1,
          ...overrides.styles,
        },
      };
    case 'footer':
      return {
        ...base,
        placeholder: overrides.placeholder ?? '{{brandName}}',
        label: overrides.label ?? 'Footer',
        styles: {
          fontFamily: 'Inter, Arial, sans-serif',
          fontSize: 11,
          color: '#6b7280',
          align: 'center',
          opacity: 1,
          ...overrides.styles,
        },
      };
    case 'rectangle':
      return {
        ...base,
        styles: {
          fill: '#e5e7eb',
          stroke: '#9ca3af',
          strokeWidth: 1,
          borderRadius: 0,
          opacity: 1,
          ...overrides.styles,
        },
      };
    case 'circle':
      return {
        ...base,
        styles: {
          fill: '#e5e7eb',
          stroke: '#9ca3af',
          strokeWidth: 1,
          opacity: 1,
          ...overrides.styles,
        },
      };
    case 'line':
    case 'divider':
      return {
        ...base,
        height: overrides.height ?? 2,
        styles: {
          stroke: '#9ca3af',
          strokeWidth: type === 'divider' ? 1 : 2,
          opacity: 1,
          ...overrides.styles,
        },
      };
    case 'qrCode':
      return {
        ...base,
        placeholder: overrides.placeholder ?? '{{invoice.invoiceNumber}}',
        label: overrides.label ?? 'QR CODE',
        styles: {
          fill: '#f3f4f6',
          stroke: '#d1d5db',
          strokeWidth: 1,
          opacity: 1,
          ...overrides.styles,
        },
      };
    case 'barcode':
      return {
        ...base,
        placeholder: overrides.placeholder ?? '{{invoice.invoiceNumber}}',
        label: overrides.label ?? 'BARCODE',
        styles: {
          fill: '#f3f4f6',
          stroke: '#d1d5db',
          strokeWidth: 1,
          opacity: 1,
          ...overrides.styles,
        },
      };
    case 'table':
      return {
        ...base,
        placeholder: overrides.placeholder ?? '{{invoice.items}}',
        label: overrides.label ?? 'Items Table',
        sampleRows: overrides.sampleRows ?? 3,
        paginate: overrides.paginate ?? true,
        repeatHeader: overrides.repeatHeader ?? true,
        paginationBottomReserve: overrides.paginationBottomReserve ?? 40,
        paginationTopReserve: overrides.paginationTopReserve ?? 40,
        height:
          overrides.height ??
          (overrides.styles?.rowHeight ?? 36) * (1 + (overrides.sampleRows ?? 3)),
        columns: overrides.columns ?? [
          { key: 'index', label: '#', width: 30 },
          { key: 'name', label: 'Item', width: 224 },
          { key: 'hsnSac', label: 'HSN/SAC', width: 70 },
          { key: 'unit', label: 'Unit', width: 50 },
          { key: 'quantity', label: 'Qty', width: 50 },
          { key: 'unitPrice', label: 'Rate', width: 90 },
          { key: 'taxRate', label: 'Tax %', width: 60 },
          { key: 'taxAmount', label: 'Tax', width: 90 },
          { key: 'lineSubTotal', label: 'Subtotal', width: 100 },
          { key: 'lineTotal', label: 'Amount', width: 100 },
        ],
        styles: {
          headerBackgroundColor: '#111827',
          headerTextColor: '#ffffff',
          borderColor: '#e5e7eb',
          alternateRowColor: '#f9fafb',
          rowHeight: 36,
          fontFamily: 'Inter, Arial, sans-serif',
          fontSize: 12,
          color: '#111827',
          visibleColumns: ['index', 'name', 'hsnSac', 'quantity', 'unitPrice', 'taxRate', 'taxAmount', 'lineTotal'],
          opacity: 1,
          ...overrides.styles,
        },
      };
    case 'signature':
      return {
        ...base,
        placeholder: overrides.placeholder ?? '{{invoice.signature.data}}',
        label: overrides.label ?? 'Signature',
        styles: {
          fill: '#ffffff',
          stroke: '#9ca3af',
          strokeWidth: 1,
          borderRadius: 2,
          fontFamily: 'Inter, Arial, sans-serif',
          fontSize: 12,
          color: '#6b7280',
          opacity: 1,
          ...overrides.styles,
        },
      };
    case 'variable':
    default:
      return {
        ...base,
        placeholder: overrides.placeholder ?? '{{invoice.invoiceNumber}}',
        label: overrides.label ?? 'Document Number',
        styles: {
          fontFamily: 'Inter, Arial, sans-serif',
          fontSize: 14,
          fontWeight: '500',
          color: '#111827',
          align: 'left',
          opacity: 1,
          ...overrides.styles,
        },
      };
  }
}

export function cloneElements(elements: EditorElement[], offset = 20): EditorElement[] {
  return elements.map((el) => ({
    ...el,
    id: createId(),
    x: el.x + offset,
    y: el.y + offset,
    styles: { ...el.styles },
    columns: el.columns ? el.columns.map((c) => ({ ...c })) : undefined,
  }));
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
