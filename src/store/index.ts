import { configureStore } from '@reduxjs/toolkit';
import editorReducer from './editorSlice';

export const store = configureStore({
  reducer: {
    editor: editorReducer,
  },
});

store.subscribe(() => {
  const state = store.getState().editor;
  const dataToSave = {
    elements: state.elements,
    absoluteElements: state.absoluteElements,
    flowElements: state.flowElements,
    page: state.page,
    background: state.background,
    editorMode: state.editorMode,
    absoluteHistory: state.absoluteHistory,
    absoluteFuture: state.absoluteFuture,
    flowHistory: state.flowHistory,
    flowFuture: state.flowFuture,
  };
  localStorage.setItem('omnibill_template_state', JSON.stringify(dataToSave));
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
