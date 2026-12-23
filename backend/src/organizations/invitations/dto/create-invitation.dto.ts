import { IsEmail, IsEnum, IsOptional } from 'class-validator';
import type { MembershipRole } from '../../../database/schema';

export class CreateInvitationDto {
  @IsEmail()
  email: string;

  @IsEnum(['owner', 'admin', 'member'])
  @IsOptional()
  role?: MembershipRole;
}
