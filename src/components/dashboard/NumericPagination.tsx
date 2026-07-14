'use client';

interface NumericPaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

export default function NumericPagination({ page, totalPages, onChange }: NumericPaginationProps) {
  if (totalPages <= 1) return null;

  const btnStyle = (active: boolean, disabled?: boolean): React.CSSProperties => ({
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: '2rem',
    height: '2rem',
    padding: '0 0.375rem',
    border: `1px solid ${active ? 'var(--cds-interactive)' : 'var(--cds-border-subtle)'}`,
    borderRadius: '4px',
    background: active ? 'var(--cds-interactive)' : 'transparent',
    color: active
      ? 'var(--cds-text-inverse)'
      : disabled
        ? 'var(--cds-text-disabled)'
        : 'var(--cds-text-primary)',
    cursor: disabled ? 'not-allowed' : 'pointer',
    fontSize: '0.875rem',
    fontFamily: 'inherit',
    fontWeight: active ? 600 : 400,
    opacity: disabled ? 0.4 : 1,
    transition: 'background 0.15s',
  });

  // Build page number sequence with ellipsis
  const pages: (number | 'ellipsis-start' | 'ellipsis-end')[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (page > 3) pages.push('ellipsis-start');
    const start = Math.max(2, page - 1);
    const end = Math.min(totalPages - 1, page + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    if (page < totalPages - 2) pages.push('ellipsis-end');
    pages.push(totalPages);
  }

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.25rem',
        marginTop: '1rem',
        flexWrap: 'wrap',
      }}
    >
      <button
        type="button"
        style={btnStyle(false, page === 1)}
        disabled={page === 1}
        onClick={() => onChange(page - 1)}
        aria-label="Previous page"
      >
        ‹
      </button>

      {pages.map((p) =>
        typeof p === 'string' ? (
          <span
            key={p}
            style={{ padding: '0 0.25rem', color: 'var(--cds-text-secondary)', lineHeight: '2rem' }}
          >
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            style={btnStyle(p === page)}
            onClick={() => p !== page && onChange(p as number)}
            aria-label={`Page ${p}`}
            aria-current={p === page ? 'page' : undefined}
          >
            {p}
          </button>
        ),
      )}

      <button
        type="button"
        style={btnStyle(false, page === totalPages)}
        disabled={page === totalPages}
        onClick={() => onChange(page + 1)}
        aria-label="Next page"
      >
        ›
      </button>
    </div>
  );
}
