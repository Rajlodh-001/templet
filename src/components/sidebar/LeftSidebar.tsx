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
    <aside className="w-[330px] bg-white border-r border-slate-200 flex h-full z-15 select-none">
      <div className="w-[80px] bg-slate-50 border-r border-slate-200 flex flex-col items-center py-4 gap-2">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = leftPanel === tab.id;
          return (
            <button
              key={tab.id}
              className={`w-16 h-16 flex flex-col items-center justify-center gap-1 rounded-lg cursor-pointer transition-all px-1 ${
                isActive
                  ? 'text-indigo-600 bg-white shadow-xs border border-slate-200/60'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
              }`}
              title={tab.label}
              onClick={() => dispatch(setLeftPanel(tab.id))}
            >
              <Icon size={18} />
              <span className="text-[9px] font-bold text-center leading-tight tracking-tight px-0.5 break-words w-full">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex-1 flex flex-col overflow-hidden">
        {leftPanel === 'sections' && <SectionsPanel />}
        {leftPanel === 'components' && (
          <div className="p-5 flex-1 overflow-auto flex flex-col">
            <h3 className="text-sm font-bold text-slate-900 mb-1 tracking-tight">Components</h3>
            <p className="text-[11px] text-slate-500 leading-normal mb-4">
              Adding into:{' '}
              <strong className="text-slate-700">
                {DOCUMENT_SECTIONS.find((s) => s.id === activeSection)?.label ?? activeSection}
              </strong>
            </p>
            <div className="grid grid-cols-2 gap-2">
              {COMPONENT_DEFINITIONS.map((comp) => {
                const Icon = ICONS[comp.icon] ?? Square;
                return (
                  <button
                    key={comp.type}
                    className="flex flex-col items-center justify-center p-3 bg-slate-50 border border-slate-200/70 rounded-lg hover:bg-white hover:border-slate-300 hover:shadow-xs transition-all cursor-pointer text-slate-700"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('application/x-element-type', comp.type);
                    }}
                    onClick={() => dispatch(addElementOfType({ type: comp.type as ElementType }))}
                  >
                    <div className="mb-1 text-slate-500">
                      <Icon size={18} />
                    </div>
                    <span className="text-[10px] font-semibold tracking-tight text-center">{comp.label}</span>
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
