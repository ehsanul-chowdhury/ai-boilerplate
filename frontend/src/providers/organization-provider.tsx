'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './auth-provider';
import api from '@/lib/api/client';

/**
 * Organization type
 */
export interface Organization {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  updatedAt: string;
  /** The current user's role in this organization (present in list responses) */
  role?: 'owner' | 'admin' | 'member';
}

/**
 * Membership type
 */
export interface Membership {
  id: string;
  organizationId: string;
  userId: string;
  role: 'owner' | 'admin' | 'member';
  createdAt: string;
  updatedAt: string;
}

/**
 * Organization Capabilities
 * Boolean flags for each permission
 */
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
 * Organization context value
 */
interface OrganizationContextValue {
  currentOrganization: Organization | null;
  currentMembership: Membership | null;
  organizations: Organization[];
  capabilities: OrganizationCapabilities | null;
  loading: boolean;
  switchOrganization: (orgId: string) => Promise<void>;
  refreshOrganization: () => Promise<void>;
  createOrganization: (input: { name: string; slug: string }) => Promise<Organization>;
}

const OrganizationContext = createContext<OrganizationContextValue | undefined>(
  undefined,
);

/**
 * Organization Provider
 * Provides organization context to all components
 * Manages current organization, membership, and permissions
 *
 * IMPORTANT:
 * - Must be used inside AuthProvider (requires authenticated user)
 * - Automatically loads user's organizations on mount
 * - Persists current organization in localStorage
 * - Fetches effective permissions (role + custom) from backend
 */
export function OrganizationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading: authLoading } = useAuth();
  const [currentOrg, setCurrentOrg] = useState<Organization | null>(null);
  const [membership, setMembership] = useState<Membership | null>(null);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [capabilities, setCapabilities] = useState<OrganizationCapabilities | null>(null);
  const [loading, setLoading] = useState(true);

  /**
   * Fetch user's organizations
   */
  const fetchOrganizations = async () => {
    try {
      const response = await api.get('/organizations');
      const data = response.data;
      setOrganizations(data.data || []);

      // Auto-select first org if none selected
      if (!currentOrg && data.data && data.data.length > 0) {
        const savedOrgId = localStorage.getItem('currentOrgId');
        // Fall back to the first org when the saved one isn't in this user's list
        // (e.g. it was saved by a different user on this browser)
        const orgToSelect =
          (savedOrgId && data.data.find((org: Organization) => org.id === savedOrgId)) ||
          data.data[0];

        if (orgToSelect) {
          await switchOrganization(orgToSelect.id);
        }
      }
    } catch (error) {
      console.error('Error fetching organizations:', error);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Fetch organization details and membership
   */
  const fetchOrganizationDetails = async (orgId: string) => {
    try {
      const response = await api.get(`/organizations/${orgId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching organization details:', error);
      return null;
    }
  };

  /**
   * Fetch capabilities for current organization
   */
  const fetchCapabilities = async (orgId: string) => {
    try {
      const response = await api.get(`/organizations/${orgId}/capabilities`);
      return response.data.capabilities || null;
    } catch (error) {
      console.error('Error fetching capabilities:', error);
      return null;
    }
  };

  /**
   * Switch to a different organization
   */
  const switchOrganization = async (orgId: string) => {
    try {
      setLoading(true);

      // Fetch org details
      const data = await fetchOrganizationDetails(orgId);
      if (!data) {
        throw new Error('Organization not found');
      }

      setCurrentOrg(data.organization || data);
      setMembership(data.membership);

      // Fetch capabilities
      const caps = await fetchCapabilities(orgId);
      setCapabilities(caps);

      // Save to localStorage
      localStorage.setItem('currentOrgId', orgId);
    } catch (error) {
      console.error('Error switching organization:', error);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Refresh current organization data
   */
  const refreshOrganization = async () => {
    if (currentOrg) {
      await switchOrganization(currentOrg.id);
    }
  };

  /**
   * Create an organization (the current user becomes its owner) and switch to it
   */
  const createOrganization = async (input: { name: string; slug: string }) => {
    const response = await api.post<Organization>('/organizations', input);
    const created = { ...response.data, role: 'owner' as const };
    setOrganizations((orgs) => [...orgs, created]);
    await switchOrganization(created.id);
    return created;
  };

  /**
   * Load organizations when user is authenticated
   */
  useEffect(() => {
    // Don't fetch on public pages (login, signup, auth)
    if (typeof window !== 'undefined') {
      const currentPath = window.location.pathname;
      if (['/login', '/signup', '/auth'].some(path => currentPath.startsWith(path))) {
        setLoading(false);
        return;
      }
    }

    if (!authLoading && user) {
      fetchOrganizations();
    } else if (!authLoading && !user) {
      // Clear organization state when user logs out
      localStorage.removeItem('currentOrgId');
      setCurrentOrg(null);
      setMembership(null);
      setOrganizations([]);
      setCapabilities(null);
      setLoading(false);
    }
  }, [user, authLoading]);

  return (
    <OrganizationContext.Provider
      value={{
        currentOrganization: currentOrg,
        currentMembership: membership,
        organizations,
        capabilities,
        loading,
        switchOrganization,
        refreshOrganization,
        createOrganization,
      }}
    >
      {children}
    </OrganizationContext.Provider>
  );
}

/**
 * Hook to use organization context
 */
export function useOrganization() {
  const context = useContext(OrganizationContext);
  if (context === undefined) {
    throw new Error(
      'useOrganization must be used within an OrganizationProvider',
    );
  }
  return context;
}
