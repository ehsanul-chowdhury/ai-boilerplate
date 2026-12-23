/**
 * CASL Rule structure
 * Matches backend CaslRule interface
 */
export interface CaslRule {
  action: string | string[];
  subject: string;
  conditions?: Record<string, unknown>;
  fields?: string[];
  inverted?: boolean;
  reason?: string;
}

/**
 * Role Tag
 */
export interface RoleTag {
  id: string;
  name: string;
  priority: number;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Role
 */
export interface Role {
  id: string;
  organizationId?: string;
  roleTagId: string;
  label: string;
  description?: string;
  rules: CaslRule[];
  userLimit?: number;
  isSystem: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * User Role (platform-level)
 */
export interface UserRole {
  id: string;
  userId: string;
  roleId: string;
  createdAt: string;
  role?: Role;
}

/**
 * Membership Role (organization-level)
 */
export interface MembershipRole {
  id: string;
  membershipId: string;
  roleId: string;
  createdAt: string;
  role?: Role;
}

/**
 * Create Role DTO
 */
export interface CreateRoleDto {
  organizationId?: string;
  roleTagId: string;
  label: string;
  description?: string;
  rules: CaslRule[];
  userLimit?: number;
  isSystem?: boolean;
}

/**
 * Assign Role DTO
 */
export interface AssignRoleDto {
  roleId: string;
}

/**
 * Bulk Assign Roles DTO
 */
export interface BulkAssignRolesDto {
  roleIds: string[];
}

/**
 * CASL Actions
 */
export type CaslAction = 'read' | 'create' | 'update' | 'delete' | 'manage' | 'list';

/**
 * CASL Subjects (common ones)
 */
export type CaslSubject =
  | 'Organization'
  | 'Member'
  | 'Invitation'
  | 'Settings'
  | 'Billing'
  | 'AuditLog'
  | 'all';

/**
 * Rule Builder Form State
 */
export interface RuleBuilderFormState {
  action: string[];
  subject: string;
  conditions?: Record<string, unknown>;
  fields?: string[];
  inverted?: boolean;
  reason?: string;
}

/**
 * Conditional field from backend metadata
 * Used for row-level security conditions
 */
export interface ConditionalField {
  name: string;
  label: string;
  type: 'user-id' | 'string' | 'boolean' | 'date';
  interpolation?: string;
  description?: string;
}

/**
 * Subject metadata from backend
 * Defines available actions and conditional fields per subject
 */
export interface SubjectMetadata {
  subject: string;
  label: string;
  description?: string;
  actions: string[];
  conditionalFields: ConditionalField[];
}

/**
 * Authorization metadata response from API
 * Single source of truth for subjects, actions, and conditional fields
 */
export interface AuthorizationMetadataResponse {
  subjects: SubjectMetadata[];
  allActions: string[];
}
