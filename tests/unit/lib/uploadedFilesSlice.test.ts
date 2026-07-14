import { describe, it, expect } from 'vitest';
import uploadedFilesReducer, {
  addFiles,
  updateFileStatus,
  updateFileProgress,
  removeFile,
  clearFiles,
  dismissProcessingNotification,
  dismissSelectNotification,
  type UploadedFilesState,
} from '@/lib/store/slices/uploadedFilesSlice';
import type { UploadedFile } from '@/types';

const makeFile = (overrides: Partial<UploadedFile> = {}): UploadedFile => ({
  id: 'file-1',
  name: 'document.pdf',
  size: 1024,
  status: 'pending',
  ...overrides,
});

const makeState = (overrides: Partial<UploadedFilesState> = {}): UploadedFilesState => ({
  files: [],
  processingNotificationVisible: false,
  selectNotificationVisible: false,
  sizeErrorNotificationVisible: false,
  ...overrides,
});

describe('uploadedFilesSlice', () => {
  const initialState = makeState();

  it('should return the initial state', () => {
    expect(uploadedFilesReducer(undefined, { type: 'unknown' })).toEqual({
      files: [],
      processingNotificationVisible: false,
      selectNotificationVisible: false,
      sizeErrorNotificationVisible: false,
    });
  });

  it('should handle addFiles', () => {
    const files = [makeFile({ id: 'a' }), makeFile({ id: 'b', name: 'report.xlsx' })];
    const state = uploadedFilesReducer(initialState, addFiles(files));
    expect(state.files).toHaveLength(2);
    expect(state.files[0].id).toBe('a');
    expect(state.files[1].name).toBe('report.xlsx');
  });

  it('should set notification flags when addFiles receives non-empty payload', () => {
    const state = uploadedFilesReducer(initialState, addFiles([makeFile()]));
    expect(state.processingNotificationVisible).toBe(true);
    expect(state.selectNotificationVisible).toBe(true);
  });

  it('should not set notification flags when addFiles receives empty payload', () => {
    const state = uploadedFilesReducer(initialState, addFiles([]));
    expect(state.processingNotificationVisible).toBe(false);
    expect(state.selectNotificationVisible).toBe(false);
  });

  it('should append to existing files on addFiles', () => {
    const existing = makeState({ files: [makeFile({ id: 'existing' })] });
    const state = uploadedFilesReducer(existing, addFiles([makeFile({ id: 'new' })]));
    expect(state.files).toHaveLength(2);
  });

  it('should handle updateFileStatus', () => {
    const state = makeState({ files: [makeFile({ id: 'f1', status: 'pending' })] });
    const next = uploadedFilesReducer(state, updateFileStatus({ id: 'f1', status: 'completed' }));
    expect(next.files[0].status).toBe('completed');
  });

  it('should hide processingNotification when last pending file completes', () => {
    const state = makeState({
      files: [makeFile({ id: 'f1', status: 'pending' })],
      processingNotificationVisible: true,
    });
    const next = uploadedFilesReducer(state, updateFileStatus({ id: 'f1', status: 'completed' }));
    expect(next.processingNotificationVisible).toBe(false);
  });

  it('should keep processingNotification visible while other files are still pending', () => {
    const state = makeState({
      files: [makeFile({ id: 'f1', status: 'pending' }), makeFile({ id: 'f2', status: 'pending' })],
      processingNotificationVisible: true,
    });
    const next = uploadedFilesReducer(state, updateFileStatus({ id: 'f1', status: 'completed' }));
    expect(next.processingNotificationVisible).toBe(true);
  });

  it('should set error on updateFileStatus', () => {
    const state = makeState({ files: [makeFile({ id: 'f1' })] });
    const next = uploadedFilesReducer(
      state,
      updateFileStatus({ id: 'f1', status: 'failed', error: 'Server error' }),
    );
    expect(next.files[0].error).toBe('Server error');
  });

  it('should not mutate other files on updateFileStatus', () => {
    const state = makeState({
      files: [makeFile({ id: 'f1' }), makeFile({ id: 'f2', status: 'completed' })],
    });
    const next = uploadedFilesReducer(state, updateFileStatus({ id: 'f1', status: 'failed' }));
    expect(next.files[1].status).toBe('completed');
  });

  it('should handle removeFile', () => {
    const state = makeState({ files: [makeFile({ id: 'a' }), makeFile({ id: 'b' })] });
    const next = uploadedFilesReducer(state, removeFile('a'));
    expect(next.files).toHaveLength(1);
    expect(next.files[0].id).toBe('b');
  });

  it('should clear notification flags when last file is removed', () => {
    const state = makeState({
      files: [makeFile({ id: 'only' })],
      processingNotificationVisible: true,
      selectNotificationVisible: true,
    });
    const next = uploadedFilesReducer(state, removeFile('only'));
    expect(next.files).toHaveLength(0);
    expect(next.processingNotificationVisible).toBe(false);
    expect(next.selectNotificationVisible).toBe(false);
  });

  it('should not clear notification flags when files still remain after removeFile', () => {
    const state = makeState({
      files: [makeFile({ id: 'a', status: 'pending' }), makeFile({ id: 'b', status: 'pending' })],
      processingNotificationVisible: true,
      selectNotificationVisible: true,
    });
    const next = uploadedFilesReducer(state, removeFile('a'));
    expect(next.files).toHaveLength(1);
    expect(next.processingNotificationVisible).toBe(true);
    expect(next.selectNotificationVisible).toBe(true);
  });

  it('should hide processingNotification when removed file was the last pending one', () => {
    const state = makeState({
      files: [makeFile({ id: 'a', status: 'pending' }), makeFile({ id: 'b', status: 'completed' })],
      processingNotificationVisible: true,
      selectNotificationVisible: true,
    });
    const next = uploadedFilesReducer(state, removeFile('a'));
    expect(next.files).toHaveLength(1);
    expect(next.processingNotificationVisible).toBe(false);
    expect(next.selectNotificationVisible).toBe(true);
  });

  it('should handle clearFiles', () => {
    const state = makeState({
      files: [makeFile(), makeFile({ id: 'f2' })],
      processingNotificationVisible: true,
      selectNotificationVisible: true,
    });
    const next = uploadedFilesReducer(state, clearFiles());
    expect(next.files).toHaveLength(0);
    expect(next.processingNotificationVisible).toBe(false);
    expect(next.selectNotificationVisible).toBe(false);
  });

  it('should handle dismissProcessingNotification', () => {
    const state = makeState({
      processingNotificationVisible: true,
      selectNotificationVisible: true,
    });
    const next = uploadedFilesReducer(state, dismissProcessingNotification());
    expect(next.processingNotificationVisible).toBe(false);
    expect(next.selectNotificationVisible).toBe(true);
  });

  it('should handle dismissSelectNotification', () => {
    const state = makeState({
      processingNotificationVisible: true,
      selectNotificationVisible: true,
    });
    const next = uploadedFilesReducer(state, dismissSelectNotification());
    expect(next.selectNotificationVisible).toBe(false);
    expect(next.processingNotificationVisible).toBe(true);
  });

  describe('updateFileProgress', () => {
    it('sets progress to a normal value within [0, 100]', () => {
      const state = makeState({ files: [makeFile({ id: 'f1' })] });
      const next = uploadedFilesReducer(state, updateFileProgress({ id: 'f1', progress: 50 }));
      expect(next.files[0].progress).toBe(50);
    });

    it('clamps progress to 0 when a negative value is supplied', () => {
      const state = makeState({ files: [makeFile({ id: 'f1' })] });
      const next = uploadedFilesReducer(state, updateFileProgress({ id: 'f1', progress: -10 }));
      expect(next.files[0].progress).toBe(0);
    });

    it('clamps progress to 100 when a value above 100 is supplied', () => {
      const state = makeState({ files: [makeFile({ id: 'f1' })] });
      const next = uploadedFilesReducer(state, updateFileProgress({ id: 'f1', progress: 150 }));
      expect(next.files[0].progress).toBe(100);
    });

    it('does not change other files when updating progress', () => {
      const state = makeState({
        files: [makeFile({ id: 'f1' }), makeFile({ id: 'f2' })],
      });
      const next = uploadedFilesReducer(state, updateFileProgress({ id: 'f1', progress: 75 }));
      expect(next.files[1].progress).toBeUndefined();
    });

    it('does nothing when the file id does not exist', () => {
      const state = makeState({ files: [makeFile({ id: 'f1' })] });
      const next = uploadedFilesReducer(state, updateFileProgress({ id: 'unknown', progress: 50 }));
      expect(next.files[0].progress).toBeUndefined();
    });
  });
});
