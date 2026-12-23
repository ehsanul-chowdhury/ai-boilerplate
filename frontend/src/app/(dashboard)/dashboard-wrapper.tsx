'use client';

import { OrganizationProvider } from '@/providers/organization-provider';
import { AppSidebar } from '@/components/dashboard/app-sidebar';

export function DashboardWrapper({ children }: { children: React.ReactNode }) {
  return (
    <OrganizationProvider>
      <div className="flex h-screen">
        {/* Sidebar with navigation */}
        <AppSidebar />

        {/* Main content */}
        <main className="flex-1 overflow-y-auto bg-background p-6">
          {children}
        </main>
      </div>
    </OrganizationProvider>
  );
}
