import type { EditorElement } from '../types';
import { renderMediaElement } from './renderMedia';

export function renderLogo(el: EditorElement): string {
  return renderMediaElement(el, '{{pdf.logo}}', 'Logo');
}
