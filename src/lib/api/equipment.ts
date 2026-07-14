import { isAxiosError } from 'axios';

import apiClient from '@/lib/api/axios';
import { PROXY_ROUTES } from '@/lib/api/routes';
import type { EquipmentSummaryResponse } from '@/types/equipment';

const baseURL = PROXY_ROUTES.equipmentMaster;

interface EquipmentApiError {
  status: number;
  detail: string;
}

function mapError(error: unknown): EquipmentApiError {
  if (isAxiosError(error) && error.response) {
    const { status, data } = error.response as {
      status: number;
      data: { detail?: string };
    };

    if (status === 400) return { status, detail: 'Invalid request' };
    if (status === 404) return { status, detail: 'Resource not found' };
  }

  return { status: 0, detail: 'An unexpected error occurred.' };
}

export async function getEquipmentSummaries(
  tenantId: string,
): Promise<EquipmentSummaryResponse[]> {
  try {
    const response = await apiClient.get<EquipmentSummaryResponse[]>(
      '/v1/equipment/summary',
      {
        baseURL,
        headers: { 'X-Tenant-Id': tenantId },
      },
    );
    return response.data;
  } catch (error) {
    throw mapError(error);
  }
}
