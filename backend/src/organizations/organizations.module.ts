import { Module } from '@nestjs/common';
import { DrizzleModule } from '../database/drizzle.module';
import { AuthorizationModule } from '../authorization/authorization.module';
import { OrganizationsController } from './organizations.controller';
import { OrganizationsService } from './organizations.service';
import { MembershipsController } from './memberships/memberships.controller';
import { MembershipsService } from './memberships/memberships.service';
import { InvitationsController } from './invitations/invitations.controller';
import { InvitationsService } from './invitations/invitations.service';
import { CapabilitiesController } from './capabilities/capabilities.controller';
import { CapabilitiesService } from './capabilities/capabilities.service';

/**
 * Organizations Module
 * Manages organizations, memberships, and invitations
 */
@Module({
  imports: [DrizzleModule, AuthorizationModule],
  controllers: [
    OrganizationsController,
    MembershipsController,
    InvitationsController,
    CapabilitiesController,
  ],
  providers: [
    OrganizationsService,
    MembershipsService,
    InvitationsService,
    CapabilitiesService,
  ],
  exports: [
    OrganizationsService,
    MembershipsService,
    InvitationsService,
    CapabilitiesService,
  ],
})
export class OrganizationsModule {}
