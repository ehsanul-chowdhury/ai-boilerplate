import { Injectable, BadRequestException } from '@nestjs/common';
import { PolicyHandler } from './policy-handler.interface';
import {
  PolicyAuthorizationService,
  CheckPermissionParams,
  UserDTO,
} from '../policy/policy-authorization.service';

/**
 * Organization Role Policy
 *
 * Validates claim-based authorization by retrieving and validating
 * membership policy rules from the database, and enforces access control
 */
@Injectable()
export class OrganizationRolePolicy implements PolicyHandler<CheckPermissionParams> {
  constructor(
    private readonly authorizationService: PolicyAuthorizationService,
  ) {}

  async isAllowed(
    user: UserDTO,
    permission: CheckPermissionParams,
  ): Promise<boolean> {
    if (typeof permission.organizationId === 'undefined') {
      throw new BadRequestException(
        'Permission check must supply `organizationId` parameter',
      );
    }

    // Check if user has necessary permissions in the organization
    return this.authorizationService.checkUserPermission(user, permission);
  }
}
