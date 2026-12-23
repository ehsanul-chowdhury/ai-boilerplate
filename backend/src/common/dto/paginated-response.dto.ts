export class PaginatedResponseDto<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };

  constructor(data: T[], total: number, page: number, limit: number) {
    this.data = data;
    this.meta = {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPreviousPage: page > 1,
    };
  }
}

/**
 * Helper function to build paginated response
 */
export function buildPaginatedResponse<T>(
  data: T[],
  total: number,
  pagination: { page?: number; limit?: number },
): PaginatedResponseDto<T> {
  const page = pagination.page || 1;
  const limit = pagination.limit || 10;
  return new PaginatedResponseDto(data, total, page, limit);
}
