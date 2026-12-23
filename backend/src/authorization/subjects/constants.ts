/**
 * Subject Types (namespaced)
 */
export enum SUBJECT {
  // Organization
  ORGANIZATION = 'Organization',
  ORGANIZATION_DASHBOARD = 'Organization:Dashboard',
  ORGANIZATION_MEMBER = 'Organization:Member',
  ORGANIZATION_SETTINGS = 'Organization:Settings',
  ORGANIZATION_INVITATION = 'Organization:Invitation',
  ORGANIZATION_AUDIT_LOG = 'Organization:AuditLog',
  ORGANIZATION_REPORT = 'Organization:Report',

  // Billing
  BILLING_SUBSCRIPTION = 'Billing:Subscription',
  BILLING_INVOICE = 'Billing:Invoice',
  BILLING_PAYMENT_METHOD = 'Billing:PaymentMethod',

  // Feature Flags
  FEATURE_FLAG = 'FeatureFlag',

  // Notifications
  NOTIFICATION = 'Notification',

  // Projects & Tasks (Example entities)
  PROJECT = 'Project',
  TASK = 'Project:Task',
}

/**
 * Action Types
 */
export enum ACTION {
  READ = 'read',
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  MANAGE = 'manage',
  LIST = 'list',
}

/**
 * Conditional Field Definition for row-level security
 */
export interface ConditionalField {
  name: string;
  label: string;
  type: 'user-id' | 'string' | 'boolean' | 'date';
  interpolation?: string; // e.g., '{{user.id}}'
  description?: string;
}

/**
 * Subject Metadata Definition
 */
export interface SubjectMetadata {
  subject: SUBJECT;
  label: string;
  description?: string;
  actions: ACTION[];
  conditionalFields: ConditionalField[];
}

/**
 * Full metadata for all subjects
 * This is the single source of truth for authorization metadata
 */
export const SUBJECT_METADATA: SubjectMetadata[] = [
  // Organization namespace
  {
    subject: SUBJECT.ORGANIZATION,
    label: 'Organization',
    description: 'Organization-level access',
    actions: [ACTION.READ, ACTION.UPDATE, ACTION.DELETE],
    conditionalFields: [],
  },
  {
    subject: SUBJECT.ORGANIZATION_DASHBOARD,
    label: 'Dashboard',
    description: 'Organization dashboard access',
    actions: [ACTION.READ],
    conditionalFields: [],
  },
  {
    subject: SUBJECT.ORGANIZATION_MEMBER,
    label: 'Members',
    description: 'Organization member management',
    actions: [
      ACTION.READ,
      ACTION.CREATE,
      ACTION.UPDATE,
      ACTION.DELETE,
      ACTION.LIST,
    ],
    conditionalFields: [],
  },
  {
    subject: SUBJECT.ORGANIZATION_SETTINGS,
    label: 'Settings',
    description: 'Organization settings management',
    actions: [ACTION.READ, ACTION.UPDATE],
    conditionalFields: [],
  },
  {
    subject: SUBJECT.ORGANIZATION_INVITATION,
    label: 'Invitations',
    description: 'Invitation management',
    actions: [
      ACTION.READ,
      ACTION.CREATE,
      ACTION.UPDATE,
      ACTION.DELETE,
      ACTION.LIST,
    ],
    conditionalFields: [],
  },
  {
    subject: SUBJECT.ORGANIZATION_AUDIT_LOG,
    label: 'Audit Log',
    description: 'Audit log access',
    actions: [ACTION.READ, ACTION.LIST],
    conditionalFields: [],
  },
  {
    subject: SUBJECT.ORGANIZATION_REPORT,
    label: 'Reports',
    description: 'Organization reports access',
    actions: [ACTION.READ, ACTION.CREATE, ACTION.LIST],
    conditionalFields: [],
  },

  // Billing namespace
  {
    subject: SUBJECT.BILLING_SUBSCRIPTION,
    label: 'Subscription',
    description: 'Subscription management',
    actions: [ACTION.READ, ACTION.UPDATE],
    conditionalFields: [],
  },
  {
    subject: SUBJECT.BILLING_INVOICE,
    label: 'Invoices',
    description: 'Invoice access',
    actions: [ACTION.READ, ACTION.LIST],
    conditionalFields: [],
  },
  {
    subject: SUBJECT.BILLING_PAYMENT_METHOD,
    label: 'Payment Methods',
    description: 'Payment method management',
    actions: [ACTION.READ, ACTION.CREATE, ACTION.UPDATE, ACTION.DELETE],
    conditionalFields: [],
  },

  // Feature Flags
  {
    subject: SUBJECT.FEATURE_FLAG,
    label: 'Feature Flags',
    description: 'Feature flag access',
    actions: [ACTION.READ],
    conditionalFields: [],
  },

  // Notifications
  {
    subject: SUBJECT.NOTIFICATION,
    label: 'Notifications',
    description: 'Notification management',
    actions: [ACTION.READ, ACTION.UPDATE, ACTION.LIST],
    conditionalFields: [],
  },

  // Projects & Tasks
  {
    subject: SUBJECT.PROJECT,
    label: 'Projects',
    description: 'Project management',
    actions: [
      ACTION.READ,
      ACTION.CREATE,
      ACTION.UPDATE,
      ACTION.DELETE,
      ACTION.LIST,
    ],
    conditionalFields: [],
  },
  {
    subject: SUBJECT.TASK,
    label: 'Tasks',
    description: 'Task management within projects',
    actions: [
      ACTION.READ,
      ACTION.CREATE,
      ACTION.UPDATE,
      ACTION.DELETE,
      ACTION.LIST,
    ],
    conditionalFields: [
      {
        name: 'createdBy',
        label: 'Created by me',
        type: 'user-id',
        interpolation: '{{user.id}}',
        description: 'Only tasks created by the user',
      },
      {
        name: 'assignedTo',
        label: 'Assigned to me',
        type: 'user-id',
        interpolation: '{{user.id}}',
        description: 'Only tasks assigned to the user',
      },
    ],
  },
];

/**
 * Get metadata for a specific subject
 */
export function getSubjectMetadata(
  subject: SUBJECT,
): SubjectMetadata | undefined {
  return SUBJECT_METADATA.find((m) => m.subject === subject);
}

/**
 * Get all organization-level subjects
 */
export function getOrganizationSubjects(): SubjectMetadata[] {
  return SUBJECT_METADATA;
}

/**
 * Get all available actions
 */
export function getAllActions(): ACTION[] {
  return Object.values(ACTION);
}
