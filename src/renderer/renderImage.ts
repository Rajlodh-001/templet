import type { EditorElement } from '../types';
import { renderMediaElement } from './renderMedia';

export function renderImage(el: EditorElement): string {
  return renderMediaElement(el, el.placeholder || '', el.label ?? 'Image');
}
