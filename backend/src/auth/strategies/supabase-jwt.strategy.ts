import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import * as jwksRsa from 'jwks-rsa';

/**
 * JWT Payload from Supabase token
 */
export interface JwtPayload {
  sub: string; // User ID
  email: string;
  role?: string;
  aud: string;
  exp: number;
}

/**
 * User object attached to request
 */
export interface AuthUser {
  id: string;
  email: string;
}

/**
 * Supabase JWT Strategy
 * Validates access tokens issued by Supabase Auth using the project's JWKS.
 * Requires asymmetric JWT signing keys (the Supabase default for new projects).
 */
@Injectable()
export class SupabaseJwtStrategy extends PassportStrategy(
  Strategy,
  'supabase-jwt',
) {
  constructor(private configService: ConfigService) {
    const supabaseUrl = configService
      .get<string>('supabase.url')
      ?.replace(/\/$/, '');

    if (!supabaseUrl) {
      throw new Error('SUPABASE_URL is not configured.');
    }

    // JWKS URL for fetching public keys (for ES256 tokens)
    const jwksUri = `${supabaseUrl}/auth/v1/.well-known/jwks.json`;

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,

      // Verify with the project's published signing keys (asymmetric JWTs)
      secretOrKeyProvider: jwksRsa.passportJwtSecret({
        cache: true,
        rateLimit: true,
        jwksRequestsPerMinute: 10,
        jwksUri,
      }),

      algorithms: ['ES256', 'RS256'],
      // Only accept user access tokens issued by this Supabase project
      issuer: `${supabaseUrl}/auth/v1`,
      audience: 'authenticated',
    });
  }

  /**
   * Validates JWT payload and returns user object
   * This user object will be attached to request.user
   */
  async validate(payload: JwtPayload): Promise<AuthUser> {
    if (!payload.sub || !payload.email) {
      throw new UnauthorizedException('Invalid token payload');
    }

    return {
      id: payload.sub,
      email: payload.email,
    };
  }
}
