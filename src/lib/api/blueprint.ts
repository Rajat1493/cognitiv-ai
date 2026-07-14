import apiClient from '@/lib/api/axios';
import { PROXY_ROUTES } from '@/lib/api/routes';
import { BlueprintStatus } from '@/types/blueprint';

const baseURL = PROXY_ROUTES.blueprint;

export interface SaveCanvasNodeRequest {
  structureNodeId: string;
  parentNodeId: string | null;
  nodeName: string;
  nodeType: string;
  sequenceNo: number;
  contentText?: string;
  active: boolean;
  required?: boolean;
  properties?: Record<string, Record<string, unknown>>;
  // New fields populated from updated CanvasNode shape (Gap 14)
  ontologyId?: string;
  currentDepth?: number;
  hitlFlag?: boolean;
  fragmentId?: string;
}

export interface SaveCanvasRequest {
  blueprintId: string | null;
  versionId: string | null;
  blueprintName: string;
  blueprintType: string;
  status: string;
  nodes: SaveCanvasNodeRequest[];
  parameters: [];
}

export interface GetCanvasResponse {
  blueprintId: string;
  blueprintName: string;
  blueprintType: string;
  versionId: string;
  version: string;
  status: string;
}

export interface TransitionBlueprintRequest {
  fromState: BlueprintStatus;
  toState: BlueprintStatus;
  effectiveDate: string;
  callerRole: string;
  userId: string;
  // CANCEL / PENDING_REVIEW transition
  reason?: string;
  // PENDING_REVIEW transition
  reviewerIds?: string[];
  approverIds?: string[];
}

export interface TransitionBlueprintResponse {
  status: BlueprintStatus;
}

export function saveCanvas(request: SaveCanvasRequest): Promise<GetCanvasResponse> {
  return apiClient
    .post<GetCanvasResponse>('/v1/blueprints/canvas', request, { baseURL })
    .then((res) => res.data);
}

export function transitionBlueprint(
  blueprintId: string,
  request: TransitionBlueprintRequest,
): Promise<TransitionBlueprintResponse> {
  return apiClient
    .post<TransitionBlueprintResponse>(`/api/v1/blueprints/${blueprintId}/transitions`, request, {
      baseURL,
    })
    .then((res) => res.data);
}
