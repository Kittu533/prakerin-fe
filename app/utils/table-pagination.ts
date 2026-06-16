export const TABLE_PAGE_SIZE_OPTIONS = [10, 20, 30, 50, 100] as const;

export type TablePageSize = (typeof TABLE_PAGE_SIZE_OPTIONS)[number];

export interface TablePaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

function sanitizePage(value: unknown): number {
  const page = Number(value);
  return Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
}

export function normalizeTableLimit(value: unknown): TablePageSize {
  const limit = Number(value);
  return TABLE_PAGE_SIZE_OPTIONS.includes(limit as TablePageSize)
    ? (limit as TablePageSize)
    : 10;
}

export function normalizeTablePaginationMeta(payload: unknown): TablePaginationMeta {
  const source = (payload as any)?.meta
    || (payload as any)?.pagination
    || (payload as any)?.data?.meta
    || (payload as any)?.data?.pagination
    || payload
    || {};

  const page = sanitizePage(source.page);
  const limit = normalizeTableLimit(source.limit);
  const total = Math.max(0, Number(source.total) || 0);
  const totalPages = Math.max(1, Number(source.totalPages) || Math.ceil(total / limit) || 1);

  return { page, limit, total, totalPages };
}

export function getTablePaginationRange(page: number, limit: number, total: number) {
  if (total <= 0) {
    return { start: 0, end: 0 };
  }

  const safePage = Math.max(1, page);
  const safeLimit = normalizeTableLimit(limit);
  const start = (safePage - 1) * safeLimit + 1;
  const end = Math.min(safePage * safeLimit, total);

  return { start, end };
}
