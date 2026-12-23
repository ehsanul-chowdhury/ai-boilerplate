import axios from 'axios';
import { createClient } from '@/lib/supabase/client';

/**
 * API Client
 * Axios instance configured to communicate with NestJS backend
 * Automatically adds JWT token to requests
 */
const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Singleton Supabase client instance
let supabaseClient: ReturnType<typeof createClient> | null = null;

const getSupabaseClient = () => {
  if (typeof window === 'undefined') {
    // Server-side: create new instance each time
    return createClient();
  }

  // Client-side: use singleton
  if (!supabaseClient) {
    supabaseClient = createClient();
  }
  return supabaseClient;
};

// Request interceptor: attach the user's access token to every browser request
api.interceptors.request.use(async (config) => {
  if (typeof window === 'undefined') {
    return config;
  }

  const {
    data: { session },
  } = await getSupabaseClient().auth.getSession();

  if (session?.access_token) {
    config.headers.Authorization = `Bearer ${session.access_token}`;
  }

  return config;
});

// Response interceptor: Handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Unauthorized - redirect to login
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  },
);

export default api;
