import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { InvitationsService } from './invitations.service';
import { CreateInvitationDto } from './dto/create-invitation.dto';
import { SupabaseAuthGuard } from '../../common/guards/supabase-auth.guard';
import { OrganizationGuard } from '../../common/guards/organization.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Authorize } from '../../authorization/decorators/authorize.decorator';
import type { AuthorizeFunc } from '../../authorization/decorators/authorize.decorator';
import { OrganizationRolePolicy } from '../../authorization/policies/organization-role.policy';
import { ACTION, SUBJECT } from '../../authorization/subjects/constants';
import type { AuthUser } from '../../auth/strategies/supabase-jwt.strategy';

/**
 * Invitations Controller
 * Manages organization invitations
 */
@Controller()
export class InvitationsController {
  constructor(private readonly invitationsService: InvitationsService) {}

  /**
   * Get all pending invitations for an organization
   * Requires: read permission on Organization:Invitation
   */
  @Get('organizations/:orgId/invitations')
  @UseGuards(SupabaseAuthGuard, OrganizationGuard)
  async findAll(
    @Authorize(OrganizationRolePolicy) authorize: AuthorizeFunc,
    @Param('orgId') orgId: string,
  ) {
    // Authorize action
    await authorize({
      organizationId: orgId,
      action: ACTION.READ,
      subject: SUBJECT.ORGANIZATION_INVITATION,
    });

    return this.invitationsService.findAll(orgId);
  }

  /**
   * Create an invitation
   * Requires: create permission on Organization:Invitation
   *
   * NOTE: Regular users can only invite as "member".
   * Only staff can assign owner/admin roles via staff endpoints.
   */
  @Post('organizations/:orgId/invitations')
  @UseGuards(SupabaseAuthGuard, OrganizationGuard)
  async create(
    @Authorize(OrganizationRolePolicy) authorize: AuthorizeFunc,
    @Param('orgId') orgId: string,
    @CurrentUser() user: AuthUser,
    @Body() createInvitationDto: CreateInvitationDto,
  ) {
    // Authorize action
    await authorize({
      organizationId: orgId,
      action: ACTION.CREATE,
      subject: SUBJECT.ORGANIZATION_INVITATION,
    });

    // Invitations always grant the member role; promote afterwards if needed
    return this.invitationsService.create(
      orgId,
      createInvitationDto.email,
      'member', // Force member role for regular invitations
      user.id,
    );
  }

  /**
   * Get invitation by token (public endpoint)
   */
  @Get('invitations/:token')
  async findByToken(@Param('token') token: string) {
    return this.invitationsService.findByToken(token);
  }

  /**
   * Accept an invitation
   * Requires authentication
   */
  @Post('invitations/:token/accept')
  @UseGuards(SupabaseAuthGuard)
  async accept(@Param('token') token: string, @CurrentUser() user: AuthUser) {
    return this.invitationsService.accept(token, user.id, user.email);
  }

  /**
   * Revoke an invitation
   * Requires: delete permission on Organization:Invitation
   */
  @Delete('organizations/:orgId/invitations/:invitationId')
  @UseGuards(SupabaseAuthGuard, OrganizationGuard)
  async revoke(
    @Authorize(OrganizationRolePolicy) authorize: AuthorizeFunc,
    @Param('orgId') orgId: string,
    @Param('invitationId') invitationId: string,
  ) {
    // Authorize action
    await authorize({
      organizationId: orgId,
      action: ACTION.DELETE,
      subject: SUBJECT.ORGANIZATION_INVITATION,
    });

    return this.invitationsService.revoke(invitationId);
  }
}
