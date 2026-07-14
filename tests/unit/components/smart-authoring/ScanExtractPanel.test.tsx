import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ScanExtractPanel from '@/components/smart-authoring/ScanExtractPanel';

const mockHandleFiles = vi.fn();

vi.mock('@/components/smart-authoring/useFileUpload', () => ({
  useFileUpload: () => ({ handleFiles: mockHandleFiles }),
  ACCEPTED_FILE_EXTENSIONS: '.pdf,.doc,.docx,.csv,.xls,.xlsx',
}));

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => {
    const messages: Record<string, string> = {
      scanExtract: 'Scan & Extract',
      dragDrop: 'Drag & drop here',
      maxFileSize: 'Maximum file size: up to 50MB Pdf, Doc, Csv, Xls',
      uploadFiles: 'Upload Files',
    };
    return messages[key] ?? key;
  },
}));

vi.mock('next/navigation', () => ({
  useParams: () => ({ locale: 'en' }),
  useRouter: () => ({ push: vi.fn() }),
}));

describe('ScanExtractPanel', () => {
  beforeEach(() => {
    mockHandleFiles.mockClear();
  });

  it('renders the section title', () => {
    render(<ScanExtractPanel />);
    expect(screen.getByText('Scan & Extract')).toBeInTheDocument();
  });

  it('renders drop zone label', () => {
    render(<ScanExtractPanel />);
    expect(screen.getByText('Drag & drop here')).toBeInTheDocument();
  });

  it('renders the file size subtext', () => {
    render(<ScanExtractPanel />);
    expect(
      screen.getByText('Maximum file size: up to 50MB Pdf, Doc, Csv, Xls'),
    ).toBeInTheDocument();
  });

  it('renders the Upload Files button', () => {
    render(<ScanExtractPanel />);
    expect(screen.getByRole('button', { name: 'Upload Files' })).toBeInTheDocument();
  });

  it('calls handleFiles when files are dropped', () => {
    render(<ScanExtractPanel />);

    const dropZone = screen.getByRole('region', { name: 'Drag & drop here' });
    const mockFile = new File(['content'], 'test.pdf', { type: 'application/pdf' });

    fireEvent.drop(dropZone, {
      dataTransfer: { files: [mockFile] },
    });

    expect(mockHandleFiles).toHaveBeenCalledWith([mockFile]);
  });

  it('adds drag-over style when dragging over the zone', () => {
    render(<ScanExtractPanel />);
    const dropZone = screen.getByRole('region', { name: 'Drag & drop here' });

    fireEvent.dragOver(dropZone);
    expect(dropZone.className).toContain('dropZoneDragOver');

    fireEvent.dragLeave(dropZone);
    expect(dropZone.className).not.toContain('dropZoneDragOver');
  });

  it('has a hidden file input', () => {
    const { container } = render(<ScanExtractPanel />);
    const input = container.querySelector('input[type="file"]');
    expect(input).toBeInTheDocument();
    expect(input).toHaveAttribute('multiple');
  });
});
