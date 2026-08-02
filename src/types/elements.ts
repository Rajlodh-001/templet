export type ElementType =
  | 'logo'
  | 'image'
  | 'text'
  | 'richText'
  | 'header'
  | 'footer'
  | 'rectangle'
  | 'circle'
  | 'line'
  | 'divider'
  | 'qrCode'
  | 'barcode'
  | 'table'
  | 'variable'
  | 'signature';

/** Bill section: start | table | end | page (repeating chrome). */
export type SectionId = 'start' | 'table' | 'end' | 'page';

export interface ElementStyles {
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  borderRadius?: number;
  opacity?: number;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: string | number;
  fontStyle?: string;
  textDecoration?: string;
  letterSpacing?: number;
  lineHeight?: number;
  align?: 'left' | 'center' | 'right' | 'justify';
  color?: string;
  backgroundColor?: string;
  headerBackgroundColor?: string;
  headerTextColor?: string;
  borderColor?: string;
  alternateRowColor?: string;
  rowHeight?: number;
  visibleColumns?: string[];
  objectFit?: 'contain' | 'cover' | 'fill';
  clubTax?: boolean;
  clubQty?: boolean;
  clubHsn?: boolean;
}

export interface TableColumn {
  key: string;
  label: string;
  width: number;
}

export interface EditorElement {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  visible: boolean;
  locked: boolean;
  zIndex: number;
  /** Which document section owns this element */
  section?: SectionId;
  placeholder?: string;
  label?: string;
  content?: string;
  /** Permanent image URL or data URL (when mediaMode is permanent) */
  src?: string;
  /** Permanent inline SVG markup */
  svgContent?: string;
  /**
   * handlebars = dynamic {{pdf.*}} placeholder
   * permanent = fixed image/SVG baked into the template
   */
  mediaMode?: 'handlebars' | 'permanent';
  /** Permanent asset kind */
  mediaType?: 'image' | 'svg';
  styles: ElementStyles;
  columns?: TableColumn[];
  sampleRows?: number;
  /**
   * When true (default for tables), overflowing rows continue onto the next
   * printed page with optional repeated headers (Puppeteer / CSS print).
   */
  paginate?: boolean;
  /** Repeat table header on each printed page (default true). */
  repeatHeader?: boolean;
  /** Extra space reserved at the bottom of each page when calculating fit. */
  paginationBottomReserve?: number;
  /** Top inset on continuation pages when calculating fit. */
  paginationTopReserve?: number;
}

export type PaperSize =
  | 'A4'
  | 'A5'
  | 'Letter'
  | 'Legal'
  | 'Thermal80'
  | 'Thermal58'
  | 'Custom';

export interface PageSettings {
  paperSize: PaperSize;
  width: number;
  height: number;
  unit: 'px' | 'mm' | 'in';
  orientation: 'portrait' | 'landscape';
  margin: { top: number; right: number; bottom: number; left: number };
  showGrid: boolean;
  showRulers: boolean;
  snapToGrid: boolean;
  snapToObjects: boolean;
  gridSize: number;
}

export interface BackgroundSettings {
  type: 'color' | 'image' | 'svg' | 'pdf';
  color: string;
  imageUrl?: string;
  svgContent?: string;
  pdfPreviewUrl?: string;
  opacity: number;
}

export interface PlaceholderVariable {
  id: string;
  key: string;
  label: string;
  category: string;
  handlebars: string;
  defaultType: ElementType;
  defaultWidth: number;
  defaultHeight: number;
}

export interface SampleData {
  pdf: Record<string, unknown>;
}
