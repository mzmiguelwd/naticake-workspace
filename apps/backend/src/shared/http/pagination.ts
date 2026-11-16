export const DEFAULT_PAGE = 1;
export const MAX_PAGE = 100_000;

export type PaginationMetaDto = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export function buildPagination(page: number, pageSize: number, total: number): PaginationMetaDto {
  return { page, pageSize, total, totalPages: Math.ceil(total / pageSize) };
}
