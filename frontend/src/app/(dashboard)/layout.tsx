import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { DashboardWrapper } from './dashboard-wrapper';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  return <DashboardWrapper>{children}</DashboardWrapper>;
}
