import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// ---------------------------------------------------------------------------
// smartAuthoring itself hardcodes the `/api/smart-authoring` proxy prefix,
// but it transitively imports `@/lib/api/axios`, which instantiates an Axios
// client using `env.NEXT_PUBLIC_APP_URL`. Stub env with the minimum fields
// the transitive imports need so the module loads in the test environment.
// ---------------------------------------------------------------------------
vi.mock('@/lib/env', () => ({
  env: {
    NEXT_PUBLIC_APP_URL: 'http://localhost:3000',
  },
}));

// attachBearerToken is a side-effect only — keep it as a no-op in unit tests.
vi.mock('@/lib/api/attachBearerToken', () => ({
  attachBearerToken: vi.fn(),
}));

// ---------------------------------------------------------------------------
// Mock axios so module-private smartAuthoringClient uses test spies.
// IMPORTANT: vi.mock is hoisted — the factory must be self-contained and must
// NOT reference outer variables (TDZ error). We store the spies on a shared
// object that is mutated before each test instead.
// ---------------------------------------------------------------------------

const axiosSpies = {
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
};

vi.mock('axios', async (importOriginal) => {
  const original = await importOriginal<typeof import('axios')>();
  return {
    ...original,
    default: {
      ...original.default,
      create: vi.fn(() => ({
        get: (...args: unknown[]) => axiosSpies.get(...args),
        post: (...args: unknown[]) => axiosSpies.post(...args),
        patch: (...args: unknown[]) => axiosSpies.patch(...args),
        interceptors: {
          request: { use: vi.fn() },
          response: { use: vi.fn() },
        },
      })),
    },
  };
});

// We need these after the mocks are set up.
import { PROXY_ROUTES } from '@/lib/api/routes';
import { getDocumentDetails, getSchemaStatus, getSchemaOutput } from '@/lib/api/smartAuthoring';

// ---------------------------------------------------------------------------
// P0 regression: correct endpoint URLs
// ---------------------------------------------------------------------------

describe('smartAuthoring — endpoint URL regression', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    axiosSpies.get.mockResolvedValue({ data: {} });
    axiosSpies.post.mockResolvedValue({ data: {} });
    axiosSpies.patch.mockResolvedValue({ data: undefined });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('getDocumentDetails calls GET /api/v1/documents/schema-status/{runId}', async () => {
    await getDocumentDetails('run-abc123');

    expect(axiosSpies.get).toHaveBeenCalledOnce();
    expect(axiosSpies.get).toHaveBeenCalledWith('/api/v1/documents/schema-status/run-abc123', {
      baseURL: PROXY_ROUTES.smartAuthoring,
    });
  });

  it('getSchemaStatus calls GET /api/v1/documents/schema-status/{runId}', async () => {
    await getSchemaStatus('run-xyz789');

    expect(axiosSpies.get).toHaveBeenCalledOnce();
    expect(axiosSpies.get).toHaveBeenCalledWith('/api/v1/documents/schema-status/run-xyz789', {
      baseURL: PROXY_ROUTES.smartAuthoring,
    });
  });

  it('getSchemaOutput calls GET /api/v1/documents/schema-output/{runId} with documentId param', async () => {
    await getSchemaOutput('run-abc123', 'doc-456');

    expect(axiosSpies.get).toHaveBeenCalledOnce();
    expect(axiosSpies.get).toHaveBeenCalledWith('/api/v1/documents/schema-output/run-abc123', {
      baseURL: PROXY_ROUTES.smartAuthoring,
      params: { documentId: 'doc-456' },
    });
  });

  it('getDocumentDetails returns the data from the response', async () => {
    const mockData = {
      documentId: 'doc-1',
      fileName: 'test.pdf',
      status: 'completed',
      sourceUri: '',
      uploadedAt: '2026-01-01',
      pages: [],
      fields: [],
    };
    axiosSpies.get.mockResolvedValueOnce({ data: mockData });

    const result = await getDocumentDetails('run-abc123');

    expect(result).toEqual(mockData);
  });

  it('getSchemaStatus returns the data from the response', async () => {
    const mockData = { status: 'completed', runId: 'run-xyz' };
    axiosSpies.get.mockResolvedValueOnce({ data: mockData });

    const result = await getSchemaStatus('run-xyz');

    expect(result).toEqual(mockData);
  });
});
