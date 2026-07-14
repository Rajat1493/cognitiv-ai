import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { DocumentDetailsDto, SchemaOutputResponse, UploadedFile } from '@/types';

export interface UploadedFilesState {
  files: UploadedFile[];
  processingNotificationVisible: boolean;
  selectNotificationVisible: boolean;
  sizeErrorNotificationVisible: boolean;
}

const initialState: UploadedFilesState = {
  files: [],
  processingNotificationVisible: false,
  selectNotificationVisible: false,
  sizeErrorNotificationVisible: false,
};

export const uploadedFilesSlice = createSlice({
  name: 'uploadedFiles',
  initialState,
  reducers: {
    addFiles(state, action: PayloadAction<UploadedFile[]>) {
      state.files.unshift(...action.payload);
      if (action.payload.length > 0) {
        state.processingNotificationVisible = true;
        state.selectNotificationVisible = true;
      }
    },
    updateFileStatus(
      state,
      action: PayloadAction<{ id: string; status: UploadedFile['status']; error?: string }>,
    ) {
      const file = state.files.find((f) => f.id === action.payload.id);
      if (file) {
        file.status = action.payload.status;
        if (action.payload.error !== undefined) {
          file.error = action.payload.error;
        }
      }
      if (state.files.every((f) => f.status !== 'pending')) {
        state.processingNotificationVisible = false;
      }
    },
    removeFile(state, action: PayloadAction<string>) {
      state.files = state.files.filter((f) => f.id !== action.payload);
      if (state.files.length === 0) {
        state.processingNotificationVisible = false;
        state.selectNotificationVisible = false;
      } else if (state.files.every((f) => f.status !== 'pending')) {
        state.processingNotificationVisible = false;
      }
    },
    clearFiles(state) {
      state.files = [];
      state.processingNotificationVisible = false;
      state.selectNotificationVisible = false;
    },
    dismissProcessingNotification(state) {
      state.processingNotificationVisible = false;
    },
    updateFileProgress(state, action: PayloadAction<{ id: string; progress: number }>) {
      const file = state.files.find((f) => f.id === action.payload.id);
      if (file) {
        file.progress = Math.min(100, Math.max(0, action.payload.progress));
      }
    },
    dismissSelectNotification(state) {
      state.selectNotificationVisible = false;
    },
    showSizeErrorNotification(state) {
      state.sizeErrorNotificationVisible = true;
    },
    dismissSizeErrorNotification(state) {
      state.sizeErrorNotificationVisible = false;
    },
    setDocumentDetails(
      state,
      action: PayloadAction<{
        id: string;
        documentId?: string;
        schemaRunId?: string;
        documentDetails: DocumentDetailsDto;
      }>,
    ) {
      const file = state.files.find((f) => f.id === action.payload.id);
      if (file) {
        if (action.payload.documentId !== undefined) {
          file.documentId = action.payload.documentId;
        }
        if (action.payload.schemaRunId !== undefined) {
          file.schemaRunId = action.payload.schemaRunId;
        }
        file.documentDetails = action.payload.documentDetails;
      }
    },
    setSchemaOutput(
      state,
      action: PayloadAction<{ id: string; schemaOutput: SchemaOutputResponse }>,
    ) {
      const file = state.files.find((f) => f.id === action.payload.id);
      if (file) {
        file.schemaOutput = action.payload.schemaOutput;
      }
    },
  },
});

export const {
  addFiles,
  updateFileStatus,
  updateFileProgress,
  removeFile,
  clearFiles,
  dismissProcessingNotification,
  dismissSelectNotification,
  showSizeErrorNotification,
  dismissSizeErrorNotification,
  setDocumentDetails,
  setSchemaOutput,
} = uploadedFilesSlice.actions;
export default uploadedFilesSlice.reducer;
