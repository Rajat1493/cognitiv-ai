import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import React from 'react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';

import {
  useFileUpload,
  UPLOAD_DURATION_MS,
  MAX_SIZE_BYTES,
} from '@/components/smart-authoring/useFileUpload';
import uploadedFilesReducer from '@/lib/store/slices/uploadedFilesSlice';
import type { DocumentDetailsDto, SchemaOutputResponse } from '@/types';

// ---------------------------------------------------------------------------
// Mock the smartAuthoring API layer
// ---------------------------------------------------------------------------

const mockUploadDocument = vi.fn();
const mockGetDocumentDetails = vi.fn();
const mockGetSchemaStatus = vi.fn();
const mockGetSchemaOutput = vi.fn();

vi.mock('@/lib/api/smartAuthoring', () => ({
  uploadDocument: (...args: unknown[]) => mockUploadDocument(...args),
  getDocumentDetails: (...args: unknown[]) => mockGetDocumentDetails(...args),
  getSchemaStatus: (...args: unknown[]) => mockGetSchemaStatus(...args),
  getSchemaOutput: (...args: unknown[]) => mockGetSchemaOutput(...args),
}));

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeStore() {
  return configureStore({ reducer: { uploadedFiles: uploadedFilesReducer } });
}

function wrapper({ store }: { store: ReturnType<typeof makeStore> }) {
  return function ({ children }: { children: React.ReactNode }) {
    return <Provider store={store}>{children}</Provider>;
  };
}

const MOCK_DOCUMENT_DETAILS: DocumentDetailsDto = {
  documentId: 'doc-001',
  fileName: 'sample.pdf',
  status: 'completed',
  sourceUri: 'https://storage.example.com/sample.pdf',
  uploadedAt: '2026-01-01T00:00:00Z',
  pages: [],
  fields: [],
};

const MOCK_SCHEMA_OUTPUT: SchemaOutputResponse = {
  $schema: 'http://json-schema.org/draft-07/schema',
  title: 'Sample Schema',
  type: 'object',
  __ocr_confidence: 0.95,
  __field_ocr_confidence: {},
  __file_type: 'pdf',
  __schema_family_id: 'family-1',
  __schema_version: '1.0',
  properties: {},
  required: [],
};

const MOCK_UPLOAD_RESPONSE = { documentId: 'doc-001', schemaRunId: 'run-abc123' };

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('useFileUpload', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // ─── handleFiles validation ────────────────────────────────────────────────

  describe('handleFiles — file validation', () => {
    it('returns 0 and dispatches no addFiles action for files exceeding MAX_SIZE_BYTES', () => {
      const store = makeStore();
      const { result } = renderHook(() => useFileUpload(), { wrapper: wrapper({ store }) });

      const oversizeFile = new File(['x'.repeat(MAX_SIZE_BYTES + 1)], 'big.pdf', {
        type: 'application/pdf',
      });
      let count = 0;
      act(() => {
        count = result.current.handleFiles([oversizeFile]);
      });

      expect(count).toBe(0);
      expect(store.getState().uploadedFiles.files).toHaveLength(0);
    });

    it('filters out files with unsupported extensions', () => {
      const store = makeStore();
      const { result } = renderHook(() => useFileUpload(), { wrapper: wrapper({ store }) });

      const badFile = new File(['data'], 'malware.exe', { type: 'application/octet-stream' });
      let count = 0;
      act(() => {
        count = result.current.handleFiles([badFile]);
      });

      expect(count).toBe(0);
      expect(store.getState().uploadedFiles.files).toHaveLength(0);
    });

    it('dispatches sizeErrorNotification when ANY file exceeds size limit', () => {
      const store = makeStore();
      const { result } = renderHook(() => useFileUpload(), { wrapper: wrapper({ store }) });

      mockUploadDocument.mockResolvedValue(MOCK_UPLOAD_RESPONSE);

      const validFile = new File(['content'], 'ok.pdf', { type: 'application/pdf' });
      const oversizeFile = new File(['x'.repeat(MAX_SIZE_BYTES + 1)], 'big.pdf', {
        type: 'application/pdf',
      });

      act(() => {
        result.current.handleFiles([validFile, oversizeFile]);
      });

      expect(store.getState().uploadedFiles.sizeErrorNotificationVisible).toBe(true);
    });

    it('accepts valid PDF file and adds it with pending status', () => {
      const store = makeStore();
      const { result } = renderHook(() => useFileUpload(), { wrapper: wrapper({ store }) });

      mockUploadDocument.mockResolvedValue(MOCK_UPLOAD_RESPONSE);
      // Prevent polling from running during this test
      mockGetDocumentDetails.mockResolvedValue({ ...MOCK_DOCUMENT_DETAILS, status: 'running' });
      mockGetSchemaStatus.mockResolvedValue({ status: 'running' });

      const file = new File(['content'], 'report.pdf', { type: 'application/pdf' });

      act(() => {
        result.current.handleFiles([file]);
      });

      const files = store.getState().uploadedFiles.files;
      expect(files).toHaveLength(1);
      expect(files[0].name).toBe('report.pdf');
      expect(files[0].status).toBe('pending');
    });
  });

  // ─── runUploadFlow — success path ─────────────────────────────────────────

  describe('runUploadFlow — success path', () => {
    it('marks file as completed after upload + polling + schema output succeed', async () => {
      const store = makeStore();
      const { result } = renderHook(() => useFileUpload(), { wrapper: wrapper({ store }) });

      mockUploadDocument.mockResolvedValue(MOCK_UPLOAD_RESPONSE);
      mockGetDocumentDetails.mockResolvedValue(MOCK_DOCUMENT_DETAILS);
      mockGetSchemaStatus.mockResolvedValue({ status: 'completed' });
      mockGetSchemaOutput.mockResolvedValue(MOCK_SCHEMA_OUTPUT);

      const file = new File(['content'], 'report.pdf', { type: 'application/pdf' });

      act(() => {
        result.current.handleFiles([file]);
      });

      // Run all pending timers (POLL_INTERVAL_MS, UPLOAD_DURATION_MS) and flush promises
      await act(async () => {
        await vi.runAllTimersAsync();
      });

      const files = store.getState().uploadedFiles.files;
      expect(files[0].status).toBe('completed');
    });
  });

  // ─── runUploadFlow — failure path ─────────────────────────────────────────

  describe('runUploadFlow — failure path', () => {
    it('marks file as failed when upload throws', async () => {
      const store = makeStore();
      const { result } = renderHook(() => useFileUpload(), { wrapper: wrapper({ store }) });

      mockUploadDocument.mockRejectedValue(new Error('Server error'));

      const file = new File(['content'], 'report.pdf', { type: 'application/pdf' });

      act(() => {
        result.current.handleFiles([file]);
      });

      await act(async () => {
        await vi.runAllTimersAsync();
      });

      const files = store.getState().uploadedFiles.files;
      expect(files[0].status).toBe('failed');
      expect(files[0].error).toBeTruthy();
    });

    it('marks file as failed when document status is error', async () => {
      const store = makeStore();
      const { result } = renderHook(() => useFileUpload(), { wrapper: wrapper({ store }) });

      mockUploadDocument.mockResolvedValue(MOCK_UPLOAD_RESPONSE);
      mockGetDocumentDetails.mockResolvedValue({ ...MOCK_DOCUMENT_DETAILS, status: 'error' });
      // Schema poller will reject on 'error' status too — any rejection fails the flow
      mockGetSchemaStatus.mockResolvedValue({ status: 'error' });

      const file = new File(['content'], 'report.pdf', { type: 'application/pdf' });

      act(() => {
        result.current.handleFiles([file]);
      });

      await act(async () => {
        await vi.runAllTimersAsync();
      });

      const files = store.getState().uploadedFiles.files;
      expect(files[0].status).toBe('failed');
    });
  });

  // ─── Constants sanity checks ──────────────────────────────────────────────

  describe('exported constants', () => {
    it('MAX_SIZE_BYTES is 10 MB', () => {
      expect(MAX_SIZE_BYTES).toBe(10 * 1024 * 1024);
    });

    it('UPLOAD_DURATION_MS is 15 seconds', () => {
      expect(UPLOAD_DURATION_MS).toBe(15_000);
    });
  });
});
