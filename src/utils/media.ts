import { useEffect, useState } from 'react';

/** Load an HTMLImageElement from a URL / data URL for Konva. */
export function useHtmlImage(url?: string): HTMLImageElement | undefined {
  const [image, setImage] = useState<HTMLImageElement | undefined>();

  useEffect(() => {
    if (!url) {
      setImage(undefined);
      return;
    }

    let cancelled = false;
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!cancelled) setImage(img);
    };
    img.onerror = () => {
      if (!cancelled) setImage(undefined);
    };
    img.src = url;

    return () => {
      cancelled = true;
    };
  }, [url]);

  return image;
}

/** Convert SVG markup to a data URL for <img> / Konva. */
export function svgToDataUrl(svg: string): string {
  const trimmed = svg.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:')) return trimmed;
  const encoded = encodeURIComponent(trimmed)
    .replace(/'/g, '%27')
    .replace(/"/g, '%22');
  return `data:image/svg+xml;charset=utf-8,${encoded}`;
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}

export function isPermanentMedia(el: {
  mediaMode?: 'handlebars' | 'permanent';
}): boolean {
  return el.mediaMode === 'permanent';
}

export function getPermanentPreviewUrl(el: {
  mediaMode?: 'handlebars' | 'permanent';
  mediaType?: 'image' | 'svg';
  src?: string;
  svgContent?: string;
}): string | undefined {
  if (el.mediaMode !== 'permanent') return undefined;
  if ((el.mediaType === 'svg' || el.svgContent) && el.svgContent) {
    return svgToDataUrl(el.svgContent);
  }
  if (el.src) return el.src;
  return undefined;
}
