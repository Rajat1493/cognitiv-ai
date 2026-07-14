import { configureStore } from '@reduxjs/toolkit';
import uploadedFilesReducer from './slices/uploadedFilesSlice';
import blueprintStudioReducer from './slices/blueprintStudioSlice';

export const makeStore = () =>
  configureStore({
    reducer: {
      uploadedFiles: uploadedFilesReducer,
      blueprintStudio: blueprintStudioReducer,
    },
  });

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
