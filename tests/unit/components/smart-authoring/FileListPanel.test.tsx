import { describe, it, expect, vi, beforeEach, afterAll } from 'vitest';
import { act, render, screen, fireEvent } from '@testing-library/react';
import FileListPanel from '@/components/smart-authoring/FileListPanel';
import type { UploadedFile } from '@/types';

// --- IntersectionObserver mock ---
type IntersectionCallback = (entries: { isIntersecting: boolean }[]) => void;
let intersectionCallback: IntersectionCallback | null = null;

const mockObserve = vi.fn();
const mockDisconnect = vi.fn();

vi.stubGlobal(
  'IntersectionObserver',
  vi.fn((cb: IntersectionCallback) => {
    intersectionCallback = cb;
    return { observe: mockObserve, disconnect: mockDisconnect };
  }),
);

/** Trigger the sentinel becoming visible */
function triggerIntersection(isIntersecting = true) {
  act(() => {
    intersectionCallback?.([{ isIntersecting }]);
  });
}

const mockDispatch = vi.fn();
const mockPush = vi.fn();

// Mutable holder so individual tests can override the files list
let mockFiles: UploadedFile[] = [];

vi.mock('@/components/smart-authoring/useFileUpload', () => ({
  UPLOAD_DURATION_MS: 15000,
  ACCEPTED_FILE_EXTENSIONS: '.pdf,.doc,.docx,.csv,.xls,.xlsx,.jpg,.jpeg',
  useFileUpload: vi.fn(),
}));

vi.mock('@/lib/store/hooks', () => ({
  useAppDispatch: () => mockDispatch,
  useAppSelector: (selector: (s: { uploadedFiles: { files: UploadedFile[] } }) => unknown) =>
    selector({ uploadedFiles: { files: mockFiles } }),
}));

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string, params?: Record<string, string>) => {
    const messages: Record<string, string> = {
      noFiles: 'No files are uploaded. Yet.',
      clearSession: 'Clear Session',
      editInBlueprintStudio: 'Edit in Blueprint Studio',
      'filters.all': 'All',
      'filters.failed': 'Failed',
      'filters.completed': 'Completed',
      'status.pending': 'Pending',
      'status.completed': 'Completed',
      'status.failed': 'Failed',
      removeFile: `Remove ${params?.name ?? ''}`,
    };
    return messages[key] ?? key;
  },
}));

vi.mock('next/navigation', () => ({
  useParams: () => ({ locale: 'en' }),
  useRouter: () => ({ push: mockPush }),
}));

const makeFile = (overrides: Partial<UploadedFile> = {}): UploadedFile => ({
  id: 'file-1',
  name: 'document.pdf',
  size: 2048,
  status: 'pending',
  ...overrides,
});

describe('FileListPanel', () => {
  afterAll(() => {
    vi.unstubAllGlobals();
  });

  beforeEach(() => {
    mockFiles = [];
    mockDispatch.mockClear();
    mockPush.mockClear();
    intersectionCallback = null;
    mockObserve.mockClear();
    mockDisconnect.mockClear();
  });

  it('renders empty state when no files', () => {
    render(<FileListPanel />);
    expect(screen.getByText('No files are uploaded. Yet.')).toBeInTheDocument();
  });

  it('renders filter tabs', () => {
    render(<FileListPanel />);
    expect(screen.getByText('All')).toBeInTheDocument();
    expect(screen.getByText('Failed')).toBeInTheDocument();
    expect(screen.getByText('Completed')).toBeInTheDocument();
  });

  it('renders file names when files exist', () => {
    mockFiles = [makeFile({ name: 'report.pdf' }), makeFile({ id: 'f2', name: 'data.csv' })];
    render(<FileListPanel />);
    expect(screen.getByText('report.pdf')).toBeInTheDocument();
    expect(screen.getByText('data.csv')).toBeInTheDocument();
  });

  it('renders formatted file size', () => {
    mockFiles = [makeFile({ size: 1536 })]; // 1.5 KB
    render(<FileListPanel />);
    expect(screen.getByText('1.5 KB')).toBeInTheDocument();
  });

  it('renders checkmark indicator with accessible label for completed file', () => {
    mockFiles = [makeFile({ status: 'completed' })];
    render(<FileListPanel />);
    // Completed files render a non-interactive img indicator, not a button
    expect(screen.getByRole('img', { name: 'Completed' })).toBeInTheDocument();
    // Filter pill shows the completion count
    expect(screen.getByText(/completed \(\d+\)/i)).toBeInTheDocument();
  });

  it('dispatches removeFile when trash button is clicked', () => {
    mockFiles = [makeFile({ id: 'abc', name: 'test.pdf' })];
    render(<FileListPanel />);

    const removeBtn = screen.getByRole('button', { name: 'Remove test.pdf' });
    fireEvent.click(removeBtn);

    expect(mockDispatch).toHaveBeenCalled();
  });

  it('dispatches clearFiles when Clear Session is clicked', () => {
    mockFiles = [makeFile()];
    render(<FileListPanel />);

    fireEvent.click(screen.getByRole('button', { name: 'Clear Session' }));
    expect(mockDispatch).toHaveBeenCalled();
  });

  it('Clear Session button is disabled when no files', () => {
    render(<FileListPanel />);
    expect(screen.getByRole('button', { name: 'Clear Session' })).toBeDisabled();
  });

  it('navigates to blueprint-studio with hardcoded runId and documentId', () => {
    mockFiles = [
      makeFile({
        status: 'completed',
        schemaRunId: '834fb091-7e22-49f3-bbef-6b9c85bb19a87ef09b',
        documentId: 'e7918b99-314b-429c-b978-79ad3b7ef09b',
      }),
    ];
    render(<FileListPanel />);
    // Select the file first so the Edit button becomes enabled
    fireEvent.click(screen.getByRole('button', { name: /document\.pdf/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit in Blueprint Studio' }));
    expect(mockPush).toHaveBeenCalledWith(
      '/en/blueprint-studio?runId=834fb091-7e22-49f3-bbef-6b9c85bb19a87ef09b&documentId=e7918b99-314b-429c-b978-79ad3b7ef09b',
    );
  });

  describe('infinite scroll', () => {
    const makeFiles = (count: number): UploadedFile[] =>
      Array.from({ length: count }, (_, i) => makeFile({ id: `file-${i}`, name: `doc-${i}.pdf` }));

    it('list is uncapped and shows all files when count is within PAGE_SIZE', () => {
      mockFiles = makeFiles(8);
      const { container } = render(<FileListPanel />);
      const list = container.querySelector('ul') as HTMLUListElement;
      expect(list.className).not.toContain('fileListCapped');
      expect(screen.getByText('doc-7.pdf')).toBeInTheDocument();
    });

    it('list is capped and scrollable when count exceeds PAGE_SIZE', () => {
      mockFiles = makeFiles(11);
      const { container } = render(<FileListPanel />);
      const list = container.querySelector('ul') as HTMLUListElement;
      expect(list.className).toContain('fileListCapped');
    });

    it('renders only the first 10 files initially when list exceeds PAGE_SIZE', () => {
      mockFiles = makeFiles(15);
      render(<FileListPanel />);
      expect(screen.getByText('doc-0.pdf')).toBeInTheDocument();
      expect(screen.getByText('doc-9.pdf')).toBeInTheDocument();
      expect(screen.queryByText('doc-10.pdf')).not.toBeInTheDocument();
    });

    it('loads the next batch when the sentinel becomes visible', () => {
      mockFiles = makeFiles(25);
      render(<FileListPanel />);

      expect(screen.queryByText('doc-10.pdf')).not.toBeInTheDocument();

      triggerIntersection(true);

      expect(screen.getByText('doc-10.pdf')).toBeInTheDocument();
      expect(screen.queryByText('doc-20.pdf')).not.toBeInTheDocument();
    });

    it('shows all files after enough intersections', () => {
      mockFiles = makeFiles(25);
      render(<FileListPanel />);

      triggerIntersection(true); // 10 → 20
      triggerIntersection(true); // 20 → 25

      expect(screen.getByText('doc-24.pdf')).toBeInTheDocument();
    });

    it('does not render more items when sentinel is not intersecting', () => {
      mockFiles = makeFiles(15);
      render(<FileListPanel />);
      triggerIntersection(false);
      expect(screen.queryByText('doc-10.pdf')).not.toBeInTheDocument();
    });

    it('resets visible count to 10 when filter changes', () => {
      mockFiles = makeFiles(15);
      render(<FileListPanel />);

      triggerIntersection(true); // 'all' filter: 10 → 15 visible (capped at length)
      expect(screen.getByText('doc-14.pdf')).toBeInTheDocument();

      // Switch away from 'all' so filter state changes and resets visibleCount
      fireEvent.click(screen.getByRole('button', { name: /^Completed/i }));
      // Switch back to 'all' — filter changes again, visibleCount resets to PAGE_SIZE
      fireEvent.click(screen.getByRole('button', { name: /^All/i }));

      // Only the first 10 items should be visible after the reset
      expect(screen.getByText('doc-9.pdf')).toBeInTheDocument();
      expect(screen.queryByText('doc-10.pdf')).not.toBeInTheDocument();
    });
  });
});
