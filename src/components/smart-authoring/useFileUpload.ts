import { useCallback, useEffect, useRef } from 'react';
import { useAppDispatch } from '@/lib/store/hooks';
import type { AppDispatch } from '@/lib/store';
import {
  addFiles,
  setDocumentDetails,
  setSchemaOutput,
  showSizeErrorNotification,
  updateFileStatus,
} from '@/lib/store/slices/uploadedFilesSlice';
import {
  getDocumentDetails,
  getSchemaOutput,
  getSchemaStatus,
  uploadDocument,
} from '@/lib/api/smartAuthoring';
import type { DocumentDetailsDto, SchemaOutputResponse, UploadedFile } from '@/types';

const ACCEPTED_EXTENSIONS = [
  '.pdf',
  '.doc',
  '.docx',
  '.csv',
  '.xls',
  '.xlsx',
  '.jpg',
  '.jpeg',
  '.png',
  '.tiff',
  '.tif',
];
export const MAX_SIZE_BYTES = 10 * 1024 * 1024;

export const ACCEPTED_FILE_EXTENSIONS = ACCEPTED_EXTENSIONS.join(',');

// Single source of truth for the upload animation duration.
// FileListPanel.tsx reads this constant and applies it as an inline animationDuration style
// on the progress bar element, so the SCSS never needs to hardcode the value.
// This duration is also used as the *minimum* display time for the uploading state —
// both the API response AND this timer must resolve before the file is marked as completed.
export const UPLOAD_DURATION_MS = 15000;

// How often (in ms) to poll GET /api/v1/documents/{id} while status is 'running'.
const POLL_INTERVAL_MS = 20000;

// =============================================================================
// Upload API flow — extracted for independent testability
// =============================================================================

type Poller<T> = (runId: string, fileId: string) => Promise<T>;

/**
 * Handles the full API-side flow for a single file upload:
 * uploads the document, dispatches initial IDs to Redux, then runs both
 * polling pipelines concurrently, and finally fetches the schema output.
 */
async function executeUploadApiFlow(
  rawFile: File,
  fileId: string,
  dispatch: AppDispatch,
  pollDocumentStatus: Poller<DocumentDetailsDto>,
  pollSchemaStatus: Poller<void>,
): Promise<{ documentDetails: DocumentDetailsDto; schemaOutput: SchemaOutputResponse }> {
  const uploadResponse = await uploadDocument(rawFile, {
    description: rawFile.name,
    module: 'SMART_AUTHORING',
  });
  const { documentId, schemaRunId } = uploadResponse;
  // Store IDs in Redux immediately so Blueprint Studio can reference them
  // before either pipeline completes.
  dispatch(
    setDocumentDetails({
      id: fileId,
      documentId,
      schemaRunId,
      documentDetails: {
        documentId,
        fileName: rawFile.name,
        status: 'running',
        sourceUri: '',
        uploadedAt: '',
        pages: [],
        fields: [],
      },
    }),
  );

  // Run OCR document polling and schema generation polling in parallel.
  const [documentDetails] = await Promise.all([
    pollDocumentStatus(schemaRunId, fileId),
    pollSchemaStatus(schemaRunId, fileId),
  ]);

  // Both pipelines done — fetch the rich schema output.
  const schemaOutput = await getSchemaOutput(schemaRunId, documentId);
  return { documentDetails, schemaOutput };
}

export function useFileUpload() {
  const dispatch = useAppDispatch();

  // Maps fileId → active timer ID so individual timers can be cancelled on API failure.
  const timerIds = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  // Cancel all pending timers when the component unmounts.
  useEffect(() => {
    const timers = timerIds.current;
    return () => {
      timers.forEach(clearTimeout);
      timers.clear();
    };
  }, []);

  /**
   * Polls GET /api/v1/documents/{id} every POLL_INTERVAL_MS until the document
   * reaches a terminal status ('completed' or 'error').
   * Resolves with DocumentDetailsDto on success; rejects on 'error' status or API failure.
   * Timer key: `${fileId}-doc` to avoid colliding with the schema poller.
   */
  const pollDocumentStatus = useCallback(
    (runId: string, fileId: string): Promise<import('@/types').DocumentDetailsDto> =>
      new Promise((resolve, reject) => {
        const key = `${fileId}-doc`;
        const schedule = () => {
          const id = setTimeout(async () => {
            timerIds.current.delete(key);
            try {
              const details = await getDocumentDetails(runId);
              const docStatus = details.status.toLowerCase();
              if (docStatus === 'completed') {
                resolve(details);
              } else if (docStatus === 'error') {
                reject(new Error('Document processing failed.'));
              } else {
                // 'running' — schedule the next poll
                schedule();
              }
            } catch (err) {
              reject(err);
            }
          }, POLL_INTERVAL_MS);
          timerIds.current.set(key, id);
        };
        schedule();
      }),
    [],
  );

  /**
   * Polls GET /api/v1/documents/schema-status/{runId} every POLL_INTERVAL_MS until
   * the AI schema generation pipeline reaches a terminal status ('completed' or 'error').
   * Timer key: `${fileId}-schema` to avoid colliding with the document poller.
   */
  const pollSchemaStatus = useCallback(
    (runId: string, fileId: string): Promise<void> =>
      new Promise((resolve, reject) => {
        const key = `${fileId}-schema`;
        const schedule = () => {
          const id = setTimeout(async () => {
            timerIds.current.delete(key);
            try {
              const schemaStatus = await getSchemaStatus(runId);
              const schemaRunStatus = schemaStatus.status.toLowerCase();
              if (schemaRunStatus === 'completed') {
                resolve();
              } else if (schemaRunStatus === 'error') {
                reject(new Error('Schema generation failed.'));
              } else {
                schedule();
              }
            } catch (err) {
              reject(err);
            }
          }, POLL_INTERVAL_MS);
          timerIds.current.set(key, id);
        };
        schedule();
      }),
    [],
  );

  /**
   * Runs the full upload flow for a single file:
   *   1. Uploads the file via POST /api/v1/documents/upload → receives documentId + schemaRunId.
   *   2. Stores documentId and schemaRunId in Redux immediately (Blueprint Studio can reference them early).
   *   3. Runs two pipelines in parallel:
   *      a. Polls GET /documents/{id} until OCR status = 'completed'.
   *      b. Polls GET /schema-status/{runId} until schema generation = 'completed'.
   *   4. When both pipelines resolve, fetches GET /schema-output/{runId}?documentId=.
   *   5. Races the whole API flow against the UX timer (min 6 s animation).
   *   6. On success: stores documentDetails + schemaOutput in Redux, marks file 'completed'.
   *   7. On failure: cancels all timers, marks file 'failed'.
   */
  const runUploadFlow = useCallback(
    (fileId: string, rawFile: File): void => {
      // UX timer — guarantees the progress bar animates for the full duration.
      const timerPromise = new Promise<void>((resolve) => {
        const id = setTimeout(() => {
          timerIds.current.delete(`${fileId}-ux`);
          resolve();
        }, UPLOAD_DURATION_MS);
        timerIds.current.set(`${fileId}-ux`, id);
      });

      // Both the API flow and the UX timer must settle before we mark the file done.
      Promise.all([
        executeUploadApiFlow(rawFile, fileId, dispatch, pollDocumentStatus, pollSchemaStatus),
        timerPromise,
      ]).then(
        ([{ documentDetails, schemaOutput }]) => {
          dispatch(
            setDocumentDetails({
              id: fileId,
              documentId: documentDetails.documentId,
              documentDetails,
            }),
          );
          dispatch(setSchemaOutput({ id: fileId, schemaOutput }));
          dispatch(updateFileStatus({ id: fileId, status: 'completed' }));
        },
        () => {
          // Cancel all active timers for this file.
          [`${fileId}-ux`, `${fileId}-doc`, `${fileId}-schema`].forEach((key) => {
            const timerId = timerIds.current.get(key);
            if (timerId !== undefined) {
              clearTimeout(timerId);
              timerIds.current.delete(key);
            }
          });
          dispatch(
            updateFileStatus({
              id: fileId,
              status: 'failed',
              error: 'Upload or processing failed. Please try again.',
            }),
          );
        },
      );
    },
    [dispatch, pollDocumentStatus, pollSchemaStatus],
  );

  const handleFiles = useCallback(
    (rawFiles: File[]): number => {
      const hasSizeExceeded = rawFiles.some((f) => f.size > MAX_SIZE_BYTES);
      const valid = rawFiles.filter(
        (f) =>
          f.size <= MAX_SIZE_BYTES &&
          ACCEPTED_EXTENSIONS.some((ext) => f.name.toLowerCase().endsWith(ext)),
      );

      const uploadedFiles: UploadedFile[] = valid.map((file) => ({
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        name: file.name,
        size: file.size,
        status: 'pending',
        progress: 0,
      }));

      if (hasSizeExceeded) {
        dispatch(showSizeErrorNotification());
      }

      if (uploadedFiles.length > 0) {
        dispatch(addFiles(uploadedFiles));
        // Zip each Redux entry with its original File so runUploadFlow
        // has access to both the generated ID and the real File object.
        uploadedFiles.forEach((uploadedFile, i) => {
          runUploadFlow(uploadedFile.id, valid[i]);
        });
      }

      return uploadedFiles.length;
    },
    [dispatch, runUploadFlow],
  );

  return { handleFiles };
}
