import { OrganizationsTable } from '@/components/organizations/organizations-table';

export default function OrganizationsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Organizations</h1>
        <p className="text-muted-foreground">
          Manage your organizations and team members
        </p>
      </div>

      <OrganizationsTable />
    </div>
  );
}
