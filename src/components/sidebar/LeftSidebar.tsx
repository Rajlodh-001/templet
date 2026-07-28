import type { ComponentType } from 'react';
import {
  Image,
  ImagePlus,
  Type,
  AlignLeft,
  PanelTop,
  PanelBottom,
  Square,
  Circle,
  Minus,
  SeparatorHorizontal,
  QrCode,
  Barcode,
  Table,
  Braces,
  Layers,
  PaintBucket,
  FolderOpen,
  Variable,
  LayoutTemplate,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { addElementOfType, setLeftPanel } from '../../store/editorSlice';
import { COMPONENT_DEFINITIONS } from '../../utils/elements';
import type { ElementType, LeftPanelTab } from '../../types';
import { LayersPanel } from './LayersPanel';
import { BackgroundPanel } from './BackgroundPanel';
import { VariablesPanel } from './VariablesPanel';
import { AssetsPanel } from './AssetsPanel';
import { SectionsPanel } from './SectionsPanel';
import { DOCUMENT_SECTIONS } from '../../architecture/sections';

const ICONS: Record<string, ComponentType<{ size?: number }>> = {
  Image,
  ImagePlus,
  Type,
  AlignLeft,
  PanelTop,
  PanelBottom,
  Square,
  Circle,
  Minus,
  SeparatorHorizontal,
  QrCode,
  Barcode,
  Table,
  Braces,
};

const TABS: { id: LeftPanelTab; label: string; icon: ComponentType<{ size?: number }> }[] = [
  { id: 'sections', label: 'Bill', icon: LayoutTemplate },
  { id: 'components', label: 'Components', icon: Square },
  { id: 'layers', label: 'Layers', icon: Layers },
  { id: 'background', label: 'Background', icon: PaintBucket },
  { id: 'assets', label: 'Assets', icon: FolderOpen },
  { id: 'variables', label: 'Variables', icon: Variable },
];

export function LeftSidebar() {
  const dispatch = useAppDispatch();
  const leftPanel = useAppSelector((s) => s.editor.leftPanel);
  const activeSection = useAppSelector((s) => s.editor.activeSection);

  return (
    <aside className="sidebar sidebar-left">
      <div className="sidebar-tabs">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              className={`sidebar-tab ${leftPanel === tab.id ? 'active' : ''}`}
              title={tab.label}
              onClick={() => dispatch(setLeftPanel(tab.id))}
            >
              <Icon size={18} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="sidebar-content">
        {leftPanel === 'sections' && <SectionsPanel />}
        {leftPanel === 'components' && (
          <div className="panel">
            <h3 className="panel-title">Components</h3>
            <p className="panel-hint">
              Adding into:{' '}
              <strong>
                {DOCUMENT_SECTIONS.find((s) => s.id === activeSection)?.label ?? activeSection}
              </strong>
            </p>
            <div className="component-grid">
              {COMPONENT_DEFINITIONS.map((comp) => {
                const Icon = ICONS[comp.icon] ?? Square;
                return (
                  <button
                    key={comp.type}
                    className="component-item"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('application/x-element-type', comp.type);
                    }}
                    onClick={() => dispatch(addElementOfType({ type: comp.type as ElementType }))}
                  >
                    <Icon size={20} />
                    <span>{comp.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
        {leftPanel === 'layers' && <LayersPanel />}
        {leftPanel === 'background' && <BackgroundPanel />}
        {leftPanel === 'assets' && <AssetsPanel />}
        {leftPanel === 'variables' && <VariablesPanel />}
      </div>
    </aside>
  );
}
