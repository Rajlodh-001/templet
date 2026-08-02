import { LeftSidebar } from '../sidebar/LeftSidebar';
import { PropertiesPanel } from '../properties/PropertiesPanel';
import { PageCanvas } from '../canvas/PageCanvas';
import { FlowCanvas } from '../canvas/FlowCanvas';
import { Toolbar } from './Toolbar';
import { useKeyboardShortcuts, useAppSelector } from '../../hooks';

export function EditorLayout() {
  useKeyboardShortcuts();
  const editorMode = useAppSelector((s) => s.editor.editorMode);

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-slate-50 font-sans text-slate-900 select-none">
      <Toolbar />
      <div className="flex flex-1 overflow-hidden relative">
        <LeftSidebar />
        <main className="flex-1 overflow-auto relative bg-slate-100/50 flex flex-col items-center p-8">
          {editorMode === 'flow' ? <FlowCanvas /> : <PageCanvas />}
        </main>
        <PropertiesPanel />
      </div>
    </div>
  );
}
