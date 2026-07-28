import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from './useAppDispatch';
import {
  bringForward,
  copySelected,
  deleteSelected,
  duplicateSelected,
  pasteClipboard,
  redo,
  sendBackward,
  undo,
} from '../store/editorSlice';

export function useKeyboardShortcuts() {
  const dispatch = useAppDispatch();
  const selection = useAppSelector((s) => s.editor.selection);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
        return;
      }

      const mod = e.ctrlKey || e.metaKey;

      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        dispatch(undo());
        return;
      }
      if ((mod && e.key.toLowerCase() === 'y') || (mod && e.shiftKey && e.key.toLowerCase() === 'z')) {
        e.preventDefault();
        dispatch(redo());
        return;
      }
      if (mod && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        dispatch(copySelected());
        return;
      }
      if (mod && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        dispatch(pasteClipboard());
        return;
      }
      if (mod && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        dispatch(duplicateSelected());
        return;
      }
      if (mod && e.key === ']') {
        e.preventDefault();
        dispatch(bringForward());
        return;
      }
      if (mod && e.key === '[') {
        e.preventDefault();
        dispatch(sendBackward());
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selection.length) {
        e.preventDefault();
        dispatch(deleteSelected());
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dispatch, selection]);
}
