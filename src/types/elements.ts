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

/** The four document sections. `end` is a legacy alias of `bottom`. */
export type SectionId = 'page' | 'start' | 'table' | 'bottom';

export type SectionPrintRule = 'once' | 'everyPage' | 'flow' | 'afterFlow';

export type ThemeMode = 'light' | 'dark' | 'system';

/** Dummy-data length used by the "fill with content" preview button. */
export type DemoLength = 'short' | 'medium' | 'long';

/** Options controlling how the table section continues onto later pages. */
export interface SectionContinuationOptions {
  enabled: boolean;
  repeatHeader: boolean;
  /** Extra space at the top of a continuation page. */
  topReserve: number;
  /** Extra space reserved at the bottom of every page. */
  bottomReserve: number;
}

/** Configurable definition of one of the four document sections. */
export interface SectionConfig {
  id: SectionId;
  label: string;
  shortLabel: string;
  description: string;
  /** Flow order for body sections (page chrome is always first). */
  order: number;
  enabled: boolean;
  printRule: SectionPrintRule;
  repeats: boolean;
  accent: string;
  continuation: SectionContinuationOptions;
}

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
}

/** How a table cell is rendered in canvas, HTML export and preview. */
export type TableColumnType = 'text' | 'number' | 'currency' | 'percent' | 'checkbox';

export interface TableColumn {
  /** Unique column id, also the Handlebars path inside each row. */
  key: string;
  label: string;
  width: number;
  type?: TableColumnType;
  /** Optional data path when the column key differs from the data field. */
  dataKey?: string;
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
  /** Height follows content while width stays fixed (default true for text/table). */
  autoHeight?: boolean;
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

/** Keeps Start / Table / Bottom away from page edges and the header/footer bands. */
export interface SafeAreaSettings {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface PageSettings {
  paperSize: PaperSize;
  width: number;
  height: number;
  unit: 'px' | 'mm' | 'in';
  orientation: 'portrait' | 'landscape';
  margin: { top: number; right: number; bottom: number; left: number };
  /** Extra inset applied only to the body sections (never to page chrome). */
  safeArea: SafeAreaSettings;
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
