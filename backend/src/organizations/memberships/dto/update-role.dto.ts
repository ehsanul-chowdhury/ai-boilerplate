import { IsEnum } from 'class-validator';
import type { MembershipRole } from '../../../database/schema';

export class UpdateRoleDto {
  @IsEnum(['owner', 'admin', 'member'])
  role: MembershipRole;
}
