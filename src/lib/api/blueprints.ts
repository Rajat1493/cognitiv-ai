import { isAxiosError } from 'axios';

import apiClient from '@/lib/api/axios';
import { PROXY_ROUTES } from '@/lib/api/routes';
import type {
  BlueprintApiError,
  BlueprintSummaryResponse,
  CanvasResponse,
  PatchNodePropertiesResponse,
  PropertyChangeRequest,
} from '@/types/blueprint';
import type { BlueprintStructureResponse } from '@/types/blueprint/canvas';

const baseURL = PROXY_ROUTES.blueprint;

function mapError(error: unknown): BlueprintApiError {
  if (isAxiosError(error) && error.response) {
    const { status, data } = error.response as {
      status: number;
      data: { detail?: string; conflicts?: unknown[] };
    };

    if (status === 400) return { status, detail: 'Invalid request' };
    if (status === 404) return { status, detail: 'Resource not found' };
    if (status === 409) {
      return {
        status,
        detail: data?.detail ?? 'Previous-value mismatch — no changes were persisted.',
        conflicts: data?.conflicts,
      };
    }
  }

  return { status: 0, detail: 'An unexpected error occurred.' };
}

export async function getBlueprintSummaries(tenantId: string): Promise<BlueprintSummaryResponse[]> {
  try {
    const response = await apiClient.get<BlueprintSummaryResponse[]>('/v1/blueprints/summary', {
      baseURL,
      headers: { 'X-Tenant-Id': tenantId },
    });
    return response.data;
  } catch (error) {
    throw mapError(error);
  }
}

export async function getBlueprintStructure(
  blueprintId: string,
  versionId: string,
  tenantId: string,
): Promise<BlueprintStructureResponse> {
  try {
    const response = await apiClient.get<BlueprintStructureResponse>(
      `/api/v1/blueprints/${blueprintId}/structure`,
      {
        baseURL,
        headers: { 'X-Tenant-Id': tenantId, 'X-Version-Id': versionId },
      },
    );
    return response.data;
  } catch (error) {
    throw mapError(error);
  }
}

export async function getCanvas(
  blueprintId: string,
  versionId: string,
  tenantId: string,
): Promise<CanvasResponse> {
  try {
    const response = await apiClient.get<CanvasResponse>(
      `/v1/blueprints/${blueprintId}/versions/${versionId}/canvas`,
      { baseURL, headers: { 'X-Tenant-Id': tenantId } },
    );
    return response.data;
  } catch (error) {
    throw mapError(error);
  }
}

export async function patchNodeProperties(
  blueprintId: string,
  nodeId: string,
  tenantId: string,
  userId: string,
  changes: PropertyChangeRequest[],
): Promise<PatchNodePropertiesResponse> {
  try {
    const response = await apiClient.patch<PatchNodePropertiesResponse>(
      `/v1/blueprints/${blueprintId}/nodes/${nodeId}/properties`,
      { changes },
      { baseURL, headers: { 'X-Tenant-Id': tenantId, 'X-User-Id': userId } },
    );
    return response.data;
  } catch (error) {
    throw mapError(error);
  }
}
