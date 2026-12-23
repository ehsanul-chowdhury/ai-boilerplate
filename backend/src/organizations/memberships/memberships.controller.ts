import {
  Controller,
  Get,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  Req,
} from '@nestjs/common';
import { MembershipsService } from './memberships.service';
import { UpdateRoleDto } from './dto/update-role.dto';
import { SupabaseAuthGuard } from '../../common/guards/supabase-auth.guard';
import { OrganizationGuard } from '../../common/guards/organization.guard';
import {
  Authorize,
  OrganizationRolePolicy,
  ACTION,
  SUBJECT,
} from '../../authorization';
import type { AuthorizeFunc } from '../../authorization';
import type { MembershipRole } from '../../database/schema';

/**
 * Memberships Controller
 * Manages organization members
 */
@Controller('organizations/:orgId/members')
@UseGuards(SupabaseAuthGuard, OrganizationGuard)
export class MembershipsController {
  constructor(private readonly membershipsService: MembershipsService) {}

  /**
   * Get all members of an organization
   * Uses READ action since listing is a form of reading
   */
  @Get()
  async findAll(
    @Authorize(OrganizationRolePolicy) authorize: AuthorizeFunc,
    @Param('orgId') orgId: string,
  ) {
    await authorize({
      organizationId: orgId,
      action: ACTION.READ,
      subject: SUBJECT.ORGANIZATION_MEMBER,
    });

    const members = await this.membershipsService.findAll(orgId);
    return { members };
  }

  /**
   * Update member role
   * Requires 'manage' permission on Organization:Member
   */
  @Patch(':userId')
  async updateRole(
    @Authorize(OrganizationRolePolicy) authorize: AuthorizeFunc,
    @Param('orgId') orgId: string,
    @Param('userId') userId: string,
    @Body() updateRoleDto: UpdateRoleDto,
    @Req() req: { membership: { role: MembershipRole } },
  ) {
    await authorize({
      organizationId: orgId,
      action: ACTION.MANAGE,
      subject: SUBJECT.ORGANIZATION_MEMBER,
    });

    return this.membershipsService.updateRole(
      orgId,
      userId,
      updateRoleDto.role,
      req.membership.role,
    );
  }

  /**
   * Remove a member from an organization by user ID
   * Requires 'manage' permission on Organization:Member
   */
  @Delete(':userId')
  async removeMember(
    @Authorize(OrganizationRolePolicy) authorize: AuthorizeFunc,
    @Param('orgId') orgId: string,
    @Param('userId') userId: string,
    @Req() req: { membership: { role: MembershipRole } },
  ) {
    await authorize({
      organizationId: orgId,
      action: ACTION.MANAGE,
      subject: SUBJECT.ORGANIZATION_MEMBER,
    });

    return this.membershipsService.removeMember(
      orgId,
      userId,
      req.membership.role,
    );
  }
}
