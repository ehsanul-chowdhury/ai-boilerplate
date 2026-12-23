'use client';

import { useState } from 'react';
import { Building2, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useOrganization } from '@/providers/organization-provider';
import { CreateOrganizationDialog } from './create-organization-dialog';

/**
 * Shown on organization-scoped pages when the user has no organization selected.
 * New users land here first: it lets them create their first organization.
 */
export function NoOrganization() {
  const { organizations, loading } = useOrganization();
  const [open, setOpen] = useState(false);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[50vh]">
        <p className="text-muted-foreground">Loading…</p>
      </div>
    );
  }

  const hasOrganizations = organizations.length > 0;

  return (
    <div className="flex flex-col items-center justify-center h-[50vh] gap-4 text-center">
      <div className="rounded-full bg-muted p-4">
        <Building2 className="h-8 w-8 text-muted-foreground" />
      </div>
      <div className="space-y-1">
        <h2 className="text-xl font-semibold">
          {hasOrganizations ? 'Select an organization' : 'Create your first organization'}
        </h2>
        <p className="text-muted-foreground max-w-sm">
          {hasOrganizations
            ? 'Choose an organization from the sidebar to continue.'
            : 'Organizations hold your projects and team. You can invite people once it is created.'}
        </p>
      </div>
      <Button onClick={() => setOpen(true)}>
        <Plus className="mr-2 h-4 w-4" />
        New organization
      </Button>
      <CreateOrganizationDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}
