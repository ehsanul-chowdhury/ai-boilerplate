'use client';

import { useOrganization, type OrganizationCapabilities } from '@/providers/organization-provider';
import { ReactNode } from 'react';

/**
 * Capability check function type
 */
type CapabilityCheck = (capabilities: OrganizationCapabilities) => boolean;

/**
 * Protected Action Props (New CASL-based API)
 */
interface ProtectedActionProps {
  /**
   * Function that receives capabilities and returns boolean
   * @example
   * check={(c) => c.canCreateMember}
   * check={(c) => c.canUpdateMember || c.canDeleteMember}
   * check={(c) => c.canReadBilling && c.canUpdateBilling}
   */
  check: CapabilityCheck;

  /**
   * Fallback content to show if user doesn't have permission
   * If not provided, renders null
   */
  fallback?: ReactNode;

  /**
   * Children to render if user has permission
   */
  children: ReactNode;

  /**
   * If true, shows loading state while checking permissions
   * @default false
   */
  showLoadingState?: boolean;
}

/**
 * Protected Action Component (CASL-based)
 *
 * Conditionally renders children based on user's capabilities.
 * Uses OrganizationContext to check CASL permissions.
 *
 * IMPORTANT:
 * - Must be used inside OrganizationProvider
 * - Uses capability check function for flexibility
 * - Owner role bypasses all permission checks (capabilities will all be true)
 *
 * @example
 * ```tsx
 * // Single capability
 * <ProtectedAction check={(c) => c.canCreateMember}>
 *   <Button onClick={addMember}>Add Member</Button>
 * </ProtectedAction>
 *
 * // With fallback
 * <ProtectedAction
 *   check={(c) => c.canDeleteOrganization}
 *   fallback={<p>You don't have permission to delete this organization</p>}
 * >
 *   <DeleteButton />
 * </ProtectedAction>
 *
 * // OR logic
 * <ProtectedAction check={(c) => c.canReadBilling || c.canUpdateBilling}>
 *   <BillingSection />
 * </ProtectedAction>
 *
 * // AND logic
 * <ProtectedAction check={(c) => c.canReadBilling && c.canUpdateBilling}>
 *   <BillingManagementPanel />
 * </ProtectedAction>
 * ```
 */
export function ProtectedAction({
  check,
  fallback,
  children,
  showLoadingState = false,
}: ProtectedActionProps) {
  const { capabilities, loading } = useOrganization();

  // Show loading state if requested
  if (loading && showLoadingState) {
    return fallback || null;
  }

  // If capabilities not loaded yet, deny access
  if (!capabilities) {
    return fallback || null;
  }

  // Check permission using provided function
  const hasAccess = check(capabilities);

  // Render children if user has access, otherwise render fallback
  if (!hasAccess) {
    return fallback || null;
  }

  return <>{children}</>;
}

/**
 * Protected Button Props (CASL-based)
 */
interface ProtectedButtonProps
  extends Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    'disabled' | 'title'
  > {
  /**
   * Capability check function
   * @example
   * check={(c) => c.canDeleteMember}
   */
  check: CapabilityCheck;

  /**
   * Title to show when button is disabled
   * @default "You do not have permission to perform this action"
   */
  disabledTitle?: string;

  children: ReactNode;
}

/**
 * Protected Button Component (CASL-based)
 *
 * Renders a button that is disabled if user doesn't have capability.
 * Shows tooltip when hovering over disabled button.
 *
 * @example
 * ```tsx
 * <ProtectedButton
 *   check={(c) => c.canDeleteOrganization}
 *   disabledTitle="You don't have permission to delete"
 *   onClick={handleDelete}
 * >
 *   Delete Organization
 * </ProtectedButton>
 * ```
 */
export function ProtectedButton({
  check,
  disabledTitle = 'You do not have permission to perform this action',
  children,
  ...buttonProps
}: ProtectedButtonProps) {
  const { capabilities } = useOrganization();

  // Default to disabled if capabilities not loaded
  const hasAccess = capabilities ? check(capabilities) : false;

  return (
    <button
      {...buttonProps}
      disabled={!hasAccess}
      title={!hasAccess ? disabledTitle : undefined}
    >
      {children}
    </button>
  );
}
