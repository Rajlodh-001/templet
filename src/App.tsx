import { Provider } from 'react-redux';
import { store } from './store';
import { EditorLayout } from './components/editor/EditorLayout';
import { useThemeSync } from './hooks';
import './index.css';

function ThemeSync() {
  useThemeSync();
  return null;
}

function App() {
  return (
    <Provider store={store}>
      <ThemeSync />
      <EditorLayout />
    </Provider>
  );
}

export default App;
