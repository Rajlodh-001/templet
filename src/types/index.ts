export * from './elements';

export interface EditorSnapshot {
  elements: import('./elements').EditorElement[];
  absoluteElements: import('./elements').EditorElement[];
  flowElements: import('./elements').EditorElement[];
  background: import('./elements').BackgroundSettings;
  page: import('./elements').PageSettings;
}

export type LeftPanelTab = 'components' | 'sections' | 'layers' | 'background' | 'assets' | 'variables';

export interface GuideLine {
  orientation: 'horizontal' | 'vertical';
  position: number;
}
