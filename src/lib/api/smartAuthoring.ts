import apiClient from '@/lib/api/axios';
import { PROXY_ROUTES } from '@/lib/api/routes';
import type {
  DocumentDetailsDto,
  IngestionRequestDto,
  IngestionResponseDto,
  SchemaOutputResponse,
  SchemaStatusResponse,
  StatusUpdateRequest,
} from '@/types';

const SMART_AUTHORING_BASE = '/api/v1/documents';
const baseURL = PROXY_ROUTES.smartAuthoring;

export async function uploadDocument(
  file: File,
  data: IngestionRequestDto,
): Promise<IngestionResponseDto> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('data', new Blob([JSON.stringify(data)], { type: 'application/json' }));

  const response = await apiClient.post<IngestionResponseDto>(
    `${SMART_AUTHORING_BASE}/upload`,
    formData,
    { baseURL, headers: { 'Content-Type': 'multipart/form-data' } },
  );

  return response.data;
}

// FIXME: `getDocumentDetails` and `getSchemaStatus` below call the exact same
// URL (`schema-status/${runId}`) but return different TypeScript types
// (DocumentDetailsDto vs SchemaStatusResponse). One of these URLs is wrong.
// Verify the correct endpoint with the backend team before fixing.
export async function getDocumentDetails(runId: string): Promise<DocumentDetailsDto> {
  const response = await apiClient.get<DocumentDetailsDto>(
    `${SMART_AUTHORING_BASE}/schema-status/${runId}`,
    { baseURL },
  );
  return response.data;
}

export async function updateDocumentStatus(id: string, data: StatusUpdateRequest): Promise<void> {
  await apiClient.patch(`${SMART_AUTHORING_BASE}/${id}/status`, data, { baseURL });
}

export async function getSchemaStatus(runId: string): Promise<SchemaStatusResponse> {
  const response = await apiClient.get<SchemaStatusResponse>(
    `${SMART_AUTHORING_BASE}/schema-status/${runId}`,
    { baseURL },
  );
  return response.data;
}

export async function getSchemaOutput(
  runId: string,
  documentId: string,
): Promise<SchemaOutputResponse> {
  const response = await apiClient.get<SchemaOutputResponse>(
    `${SMART_AUTHORING_BASE}/schema-output/${runId}`,
    { baseURL, params: { documentId } },
  );
  return response.data;
}
