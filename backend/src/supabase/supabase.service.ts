import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import ws from 'ws';

/**
 * Supabase Service
 * Provides Supabase client instances (anon and service role)
 */
@Injectable()
export class SupabaseService {
  private supabaseClient: SupabaseClient;
  private supabaseAdmin: SupabaseClient;

  constructor(private configService: ConfigService) {
    const supabaseUrl = this.configService.get<string>('supabase.url');
    const supabaseAnonKey = this.configService.get<string>('supabase.anonKey');
    const supabaseServiceRoleKey = this.configService.get<string>(
      'supabase.serviceRoleKey',
    );

    if (!supabaseUrl || !supabaseAnonKey) {
      throw new Error('Missing Supabase configuration');
    }

    // Client for user-level operations (respects RLS)
    this.supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
      realtime: {
        transport: ws as any,
      },
    });

    // Admin client with service role (bypasses RLS)
    if (supabaseServiceRoleKey) {
      this.supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
        realtime: {
          transport: ws as any,
        },
      });
    }
  }

  /**
   * Get Supabase client (anon key - respects RLS)
   */
  getClient(): SupabaseClient {
    return this.supabaseClient;
  }

  /**
   * Get Supabase admin client (service role - bypasses RLS)
   * Use with caution - only for admin operations
   */
  getAdminClient(): SupabaseClient {
    if (!this.supabaseAdmin) {
      throw new Error('Supabase admin client not configured');
    }
    return this.supabaseAdmin;
  }

  /**
   * Verify JWT token and get user
   */
  async verifyToken(token: string) {
    const {
      data: { user },
      error,
    } = await this.supabaseClient.auth.getUser(token);

    if (error || !user) {
      return null;
    }

    return user;
  }
}
