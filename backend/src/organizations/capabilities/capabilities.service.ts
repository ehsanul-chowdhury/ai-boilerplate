import { Injectable } from '@nestjs/common';
import { PolicyAuthorizationService } from '../../authorization/policy/policy-authorization.service';
import { ACTION, SUBJECT } from '../../authorization/subjects/constants';

export interface OrganizationCapabilities {
  // Organization
  canReadOrganization: boolean;
  canUpdateOrganization: boolean;
  canDeleteOrganization: boolean;

  // Members
  canListMembers: boolean;
  canReadMember: boolean;
  canCreateMember: boolean;
  canUpdateMember: boolean;
  canDeleteMember: boolean;

  // Invitations
  canListInvitations: boolean;
  canCreateInvitation: boolean;
  canDeleteInvitation: boolean;

  // Settings
  canReadSettings: boolean;
  canUpdateSettings: boolean;

  // Billing
  canReadBilling: boolean;
  canUpdateBilling: boolean;

  // Audit Logs
  canReadAuditLogs: boolean;
}

/**
 * Capabilities Service
 *
 * Evaluates user permissions and returns boolean capabilities
 * for use in frontend UI (button visibility, route guards, etc.)
 */
@Injectable()
export class CapabilitiesService {
  constructor(private authorizationService: PolicyAuthorizationService) {}

  /**
   * Get all capabilities for a user in an organization
   */
  async getOrganizationCapabilities(
    userId: string,
    email: string,
    organizationId: string,
  ): Promise<OrganizationCapabilities> {
    const user = { id: userId, email };

    // Helper to check permission without throwing
    const can = async (action: string, subject: string): Promise<boolean> => {
      try {
        await this.authorizationService.checkUserPermission(user, {
          organizationId,
          action,
          subject,
        });
        return true;
      } catch {
        return false;
      }
    };

    // Evaluate all permissions in parallel
    const [
      canReadOrganization,
      canUpdateOrganization,
      canDeleteOrganization,
      canListMembers,
      canReadMember,
      canCreateMember,
      canUpdateMember,
      canDeleteMember,
      canListInvitations,
      canCreateInvitation,
      canDeleteInvitation,
      canReadSettings,
      canUpdateSettings,
      canReadBilling,
      canUpdateBilling,
      canReadAuditLogs,
    ] = await Promise.all([
      can(ACTION.READ, SUBJECT.ORGANIZATION),
      can(ACTION.UPDATE, SUBJECT.ORGANIZATION),
      can(ACTION.DELETE, SUBJECT.ORGANIZATION),
      can(ACTION.LIST, SUBJECT.ORGANIZATION_MEMBER),
      can(ACTION.READ, SUBJECT.ORGANIZATION_MEMBER),
      can(ACTION.CREATE, SUBJECT.ORGANIZATION_MEMBER),
      can(ACTION.UPDATE, SUBJECT.ORGANIZATION_MEMBER),
      can(ACTION.DELETE, SUBJECT.ORGANIZATION_MEMBER),
      can(ACTION.READ, SUBJECT.ORGANIZATION_INVITATION),
      can(ACTION.CREATE, SUBJECT.ORGANIZATION_INVITATION),
      can(ACTION.DELETE, SUBJECT.ORGANIZATION_INVITATION),
      can(ACTION.READ, SUBJECT.ORGANIZATION_SETTINGS),
      can(ACTION.UPDATE, SUBJECT.ORGANIZATION_SETTINGS),
      can(ACTION.READ, SUBJECT.BILLING_SUBSCRIPTION),
      can(ACTION.UPDATE, SUBJECT.BILLING_SUBSCRIPTION),
      can(ACTION.READ, SUBJECT.ORGANIZATION_AUDIT_LOG),
    ]);

    return {
      canReadOrganization,
      canUpdateOrganization,
      canDeleteOrganization,
      canListMembers,
      canReadMember,
      canCreateMember,
      canUpdateMember,
      canDeleteMember,
      canListInvitations,
      canCreateInvitation,
      canDeleteInvitation,
      canReadSettings,
      canUpdateSettings,
      canReadBilling,
      canUpdateBilling,
      canReadAuditLogs,
    };
  }
}
