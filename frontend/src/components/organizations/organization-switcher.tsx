'use client';

import { useState } from 'react';
import { useOrganization } from '@/providers/organization-provider';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Building2, Check, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CreateOrganizationDialog } from './create-organization-dialog';
import { cn } from '@/lib/utils';
import { formatRole } from '@/lib/constants/roles';

/**
 * Organization Switcher Component
 *
 * Displays current organization and allows switching between user's organizations.
 * Uses OrganizationContext to manage current organization state.
 *
 * IMPORTANT:
 * - Must be used inside OrganizationProvider
 * - Automatically loads user's organizations
 * - Persists selection in localStorage
 *
 * @example
 * ```tsx
 * // In sidebar or header
 * <OrganizationSwitcher />
 *
 * // With custom className
 * <OrganizationSwitcher className="w-full" />
 * ```
 */
export function OrganizationSwitcher({ className }: { className?: string }) {
  const {
    currentOrganization,
    organizations,
    currentMembership,
    loading,
    switchOrganization,
  } = useOrganization();

  const [switching, setSwitching] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const handleSwitch = async (orgId: string | null) => {
    if (!orgId || orgId === currentOrganization?.id) {
      return;
    }

    try {
      setSwitching(true);
      await switchOrganization(orgId);
    } catch (error) {
      console.error('Error switching organization:', error);
    } finally {
      setSwitching(false);
    }
  };

  if (!loading && !currentOrganization) {
    return (
      <>
        <Button
          variant="outline"
          className={cn('justify-start gap-2', className)}
          onClick={() => setCreateOpen(true)}
        >
          <Plus className="size-4" />
          New organization
        </Button>
        <CreateOrganizationDialog open={createOpen} onOpenChange={setCreateOpen} />
      </>
    );
  }

  if (loading || !currentOrganization) {
    return (
      <div
        className={cn(
          'flex items-center gap-2 px-3 py-2 rounded-lg bg-muted/50 animate-pulse',
          className,
        )}
      >
        <Building2 className="size-4 text-muted-foreground" />
        <div className="h-4 w-32 bg-muted rounded" />
      </div>
    );
  }

  // If user only has one organization, show it without dropdown
  if (organizations.length === 1) {
    return (
      <div
        className={cn(
          'flex items-center gap-2 px-3 py-2 rounded-lg border bg-card',
          className,
        )}
      >
        <Building2 className="size-4 text-muted-foreground" />
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-medium">{currentOrganization.name}</span>
          {currentMembership && (
            <Badge variant="outline" className="w-fit text-xs">
              {formatRole(currentMembership.role)}
            </Badge>
          )}
        </div>
      </div>
    );
  }

  return (
    <Select
      value={currentOrganization.id}
      onValueChange={handleSwitch}
      disabled={switching}
    >
      <SelectTrigger className={cn('min-w-[200px]', className)}>
        <div className="flex items-center gap-2">
          <Building2 className="size-4 text-muted-foreground" />
          <div className="flex flex-col items-start gap-0.5">
            <span className="text-sm font-medium">
              {currentOrganization.name}
            </span>
            {currentMembership && (
              <span className="text-xs text-muted-foreground">
                {formatRole(currentMembership.role)}
              </span>
            )}
          </div>
        </div>
      </SelectTrigger>

      <SelectContent>
        {organizations.map((org) => (
          <SelectItem key={org.id} value={org.id}>
            <div className="flex items-center justify-between gap-4 w-full">
              <div className="flex flex-col items-start gap-0.5">
                <span className="text-sm font-medium">{org.name}</span>
                <span className="text-xs text-muted-foreground">{org.slug}</span>
              </div>
              {org.id === currentOrganization.id && (
                <Check className="size-4 text-primary" />
              )}
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
