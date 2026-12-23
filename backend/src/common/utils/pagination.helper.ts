import { PaginationDto } from '../dto/pagination.dto';
import { PaginatedResponseDto } from '../dto/paginated-response.dto';

/**
 * Get pagination options for relational queries
 * Use with db.query.table.findMany()
 *
 * @example
 * const orgs = await db.query.organizations.findMany({
 *   ...applyPaginationOptions(pagination),
 *   where: eq(organizations.id, orgId),
 * });
 */
export function applyPaginationOptions(pagination: PaginationDto) {
  const { page = 1, limit = 20 } = pagination;
  const offset = (page - 1) * limit;

  return {
    limit,
    offset,
  };
}

/**
 * Build paginated response with metadata
 *
 * @example
 * const data = await paginatedQuery;
 * const total = await db.select({ count: sql`count(*)` }).from(organizations);
 * return buildPaginatedResponse(data, total[0].count, pagination);
 */
export function buildPaginatedResponse<T>(
  data: T[],
  total: number,
  pagination: PaginationDto,
): PaginatedResponseDto<T> {
  return new PaginatedResponseDto(
    data,
    total,
    pagination.page || 1,
    pagination.limit || 20,
  );
}
