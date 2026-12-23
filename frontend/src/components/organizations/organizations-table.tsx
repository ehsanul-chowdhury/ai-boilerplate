'use client';

import { useMemo, useState } from 'react';
import { Building2, Check, Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatRole } from '@/lib/constants/roles';
import { useOrganization } from '@/providers/organization-provider';
import { CreateOrganizationDialog } from './create-organization-dialog';

/**
 * Lists the organizations the current user belongs to, with their role,
 * and lets them switch to or create an organization.
 */
export function OrganizationsTable() {
  const { organizations, currentOrganization, switchOrganization, loading } = useOrganization();
  const [query, setQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return organizations;
    return organizations.filter(
      (org) => org.name.toLowerCase().includes(q) || org.slug.toLowerCase().includes(q),
    );
  }, [organizations, query]);

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div className="space-y-1.5">
          <CardTitle>Your organizations</CardTitle>
          <CardDescription>Organizations you are a member of</CardDescription>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          New organization
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search organizations..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-8"
          />
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Organization</TableHead>
                <TableHead>Your role</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                    Loading…
                  </TableCell>
                </TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                    {organizations.length === 0
                      ? 'You are not a member of any organization yet.'
                      : 'No organizations match your search.'}
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((org) => {
                  const isCurrent = org.id === currentOrganization?.id;
                  return (
                    <TableRow key={org.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-muted">
                            <Building2 className="h-4 w-4 text-muted-foreground" />
                          </div>
                          <div>
                            <div className="font-medium">{org.name}</div>
                            <div className="text-sm text-muted-foreground">{org.slug}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {org.role ? <Badge variant="outline">{formatRole(org.role)}</Badge> : '—'}
                      </TableCell>
                      <TableCell>{new Date(org.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell className="text-right">
                        {isCurrent ? (
                          <Badge variant="secondary" className="gap-1">
                            <Check className="h-3 w-3" /> Current
                          </Badge>
                        ) : (
                          <Button variant="outline" size="sm" onClick={() => switchOrganization(org.id)}>
                            Switch
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>

      <CreateOrganizationDialog open={createOpen} onOpenChange={setCreateOpen} />
    </Card>
  );
}
