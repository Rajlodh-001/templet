export const DEFAULT_THEME = {
  colors: {
    primary: '#a14f1d',
    primaryContrast: '#ffffff',
    text: '#1f2937',
    heading: '#111827',
    subheading: '#4b5563',
    muted: '#6b7280',
    border: '#e5e7eb',
    rowBorder: '#f3f4f6',
    strongBorder: '#d1d5db',
    tableHeaderText: '#ffffff',
    tableHeaderBg: '#a14f1d',
    accentBg: '#f9fafb',
    accentText: '#a14f1d',
    pageBg: '#ffffff',
  },
  fonts: {
    body: '-apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    heading: '-apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    baseSize: '12px',
  },
};

export function resolveThemeColor(colorStr: string | undefined): string | undefined {
  if (!colorStr) return colorStr;
  
  // Extract token name from Handlebars syntax, e.g., {{{theme.colors.primary}}} -> theme.colors.primary
  const clean = colorStr.replace(/[{}]/g, '').trim();
  
  if (clean.startsWith('theme.colors.')) {
    const key = clean.replace('theme.colors.', '') as keyof typeof DEFAULT_THEME.colors;
    if (key in DEFAULT_THEME.colors) {
      return DEFAULT_THEME.colors[key];
    }
  }
  
  return colorStr;
}
