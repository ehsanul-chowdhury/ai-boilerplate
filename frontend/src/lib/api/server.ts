import axios from 'axios';
import { createClient } from '@/lib/supabase/server';

/**
 * Server-side API Client
 * For use in Server Components and Server Actions
 * Automatically includes JWT token from Supabase session
 */
export async function createServerApiClient() {
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const client = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1',
    headers: {
      'Content-Type': 'application/json',
      ...(session?.access_token && {
        Authorization: `Bearer ${session.access_token}`,
      }),
    },
  });

  return client;
}
