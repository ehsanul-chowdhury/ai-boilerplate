import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DRIZZLE_TOKEN } from '../database/drizzle.provider';
import type { DrizzleDB } from '../database/drizzle.provider';
import { profiles } from '../database/schema';
import { UpdateProfileDto } from './dto/update-profile.dto';

/**
 * Auth Service
 * Business logic for authentication
 */
@Injectable()
export class AuthService {
  constructor(@Inject(DRIZZLE_TOKEN) private db: DrizzleDB) {}

  /**
   * Get user profile by ID
   */
  async getProfile(userId: string) {
    const profile = await this.db.query.profiles.findFirst({
      where: eq(profiles.id, userId),
    });

    if (!profile) {
      throw new NotFoundException('Profile not found');
    }

    return profile;
  }

  /**
   * Update user profile
   */
  async updateProfile(userId: string, dto: UpdateProfileDto) {
    // Check if profile exists
    const existingProfile = await this.db.query.profiles.findFirst({
      where: eq(profiles.id, userId),
    });

    if (!existingProfile) {
      throw new NotFoundException('Profile not found');
    }

    // Build update object with only provided fields
    const updateData: Partial<typeof profiles.$inferInsert> = {
      updatedAt: new Date(),
    };

    if (dto.fullName !== undefined) {
      updateData.fullName = dto.fullName;
    }
    if (dto.bio !== undefined) {
      updateData.bio = dto.bio;
    }
    if (dto.website !== undefined) {
      updateData.website = dto.website;
    }
    if (dto.avatarUrl !== undefined) {
      updateData.avatarUrl = dto.avatarUrl;
    }

    // Update profile
    const [updatedProfile] = await this.db
      .update(profiles)
      .set(updateData)
      .where(eq(profiles.id, userId))
      .returning();

    return updatedProfile;
  }
}
