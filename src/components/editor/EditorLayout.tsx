import { LeftSidebar } from '../sidebar/LeftSidebar';
import { PropertiesPanel } from '../properties/PropertiesPanel';
import { PageCanvas } from '../canvas/PageCanvas';
import { Toolbar } from './Toolbar';
import { useKeyboardShortcuts } from '../../hooks';

export function EditorLayout() {
  useKeyboardShortcuts();

  return (
    <div className="editor-app">
      <Toolbar />
      <div className="editor-body">
        <LeftSidebar />
        <main className="editor-canvas-wrap">
          <PageCanvas />
        </main>
        <PropertiesPanel />
      </div>
    </div>
  );
}
