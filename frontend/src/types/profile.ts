/**
 * User Profile type
 * Matches the profiles table in the backend
 */
export interface Profile {
  id: string
  email: string
  fullName: string | null
  avatarUrl: string | null
  bio: string | null
  website: string | null
  createdAt: string
  updatedAt: string
}

/**
 * DTO for updating user profile
 */
export interface UpdateProfileDto {
  fullName?: string
  bio?: string
  website?: string
  avatarUrl?: string
}

/**
 * Response from GET /auth/me
 */
export type ProfileResponse = Profile

/**
 * Response from PATCH /auth/me
 */
export type UpdateProfileResponse = Profile
