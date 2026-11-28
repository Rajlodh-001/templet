export * from './elements';

export interface EditorSnapshot {
  elements: import('./elements').EditorElement[];
  background: import('./elements').BackgroundSettings;
  page: import('./elements').PageSettings;
  sections: import('./elements').SectionConfig[];
}

export type LeftPanelTab = 'components' | 'sections' | 'layers' | 'background' | 'assets' | 'variables';

export interface GuideLine {
  orientation: 'horizontal' | 'vertical';
  position: number;
}
