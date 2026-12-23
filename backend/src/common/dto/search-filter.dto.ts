import { IsOptional, IsString } from 'class-validator';
import { PaginationDto } from './pagination.dto';

export class SearchFilterDto extends PaginationDto {
  @IsOptional()
  @IsString()
  search?: string; // Generic search term

  @IsOptional()
  filters?: Record<string, any>; // Dynamic filters (projects define)
}
