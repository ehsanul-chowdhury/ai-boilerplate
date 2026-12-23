import { Controller, Get, Patch, Body, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { SupabaseAuthGuard } from '../common/guards/supabase-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUser } from './strategies/supabase-jwt.strategy';
import { UpdateProfileDto } from './dto/update-profile.dto';

/**
 * Auth Controller
 * Handles authentication-related endpoints
 *
 * Note: Sign up/sign in is handled by Supabase Auth directly from frontend
 * This controller only provides business logic endpoints
 */
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * Get current authenticated user
   * @returns User profile data
   */
  @Get('me')
  @UseGuards(SupabaseAuthGuard)
  async getMe(@CurrentUser() user: AuthUser) {
    return this.authService.getProfile(user.id);
  }

  /**
   * Update current user profile
   * @returns Updated profile data
   */
  @Patch('me')
  @UseGuards(SupabaseAuthGuard)
  async updateMe(
    @CurrentUser() user: AuthUser,
    @Body() updateProfileDto: UpdateProfileDto,
  ) {
    return this.authService.updateProfile(user.id, updateProfileDto);
  }
}
