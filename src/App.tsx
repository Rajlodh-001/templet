import { Provider } from 'react-redux';
import { store } from './store';
import { EditorLayout } from './components/editor/EditorLayout';
import './index.css';

function App() {
  return (
    <Provider store={store}>
      <EditorLayout />
    </Provider>
  );
}

export default App;
