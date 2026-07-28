import type { EditorElement } from '../types';
import { renderMediaElement } from './renderMedia';

export function renderQRCode(el: EditorElement): string {
  return renderMediaElement(el, '{{pdf.qrCode}}', 'QR Code');
}

export function renderBarcode(el: EditorElement): string {
  return renderMediaElement(el, el.placeholder || '{{pdf.documentNumber}}', 'Barcode');
}
