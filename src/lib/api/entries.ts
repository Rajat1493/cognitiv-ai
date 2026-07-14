import type { Entry, EntryFilters, PaginatedResponse } from '@/types/entry';

export function filterAndPaginateEntries(
  source: Entry[],
  filters: EntryFilters,
): PaginatedResponse<Entry> {
  const { status, sub, search = '', sort = 'date-desc', page = 1, pageSize = 20 } = filters;

  let result = [...source];

  // Filter by status
  if (status) {
    result = result.filter((e) => e.status === status);
  }

  // Filter by sub-type
  if (sub && sub !== 'all') {
    result = result.filter((e) => e.type === sub);
  }

  // Search by entryId or category
  if (search.trim()) {
    const searchQuery = search.trim().toLowerCase();
    result = result.filter(
      (e) =>
        e.entryId.toLowerCase().includes(searchQuery) ||
        e.category.toLowerCase().includes(searchQuery) ||
        e.version.toLowerCase().includes(searchQuery),
    );
  }

  // Sort
  switch (sort) {
    case 'date-asc':
      result = result.reverse();
      break;
    case 'name-asc':
      result = result.sort((a, b) => a.entryId.localeCompare(b.entryId));
      break;
    case 'name-desc':
      result = result.sort((a, b) => b.entryId.localeCompare(a.entryId));
      break;
    case 'status':
      result = result.sort((a, b) => a.status.localeCompare(b.status));
      break;
    // date-desc: default order (newest = highest index)
    default:
      break;
  }

  const total = result.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  const items = result.slice(start, start + pageSize);

  return { items, total, page: safePage, pageSize, totalPages };
}
