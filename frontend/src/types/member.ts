import type { MembershipRole } from '@/lib/constants/roles'

/**
 * CASL Rule structure
 */
export interface CaslRule {
  action: string | string[]
  subject: string
  conditions?: Record<string, unknown>
  fields?: string[]
  inverted?: boolean
  reason?: string
}

/**
 * CASL Role assigned to a member
 */
export interface CaslRole {
  id: string
  label: string
  description: string | null
  rules: CaslRule[]
}

/**
 * Organization Member with profile data
 * Returned from GET /organizations/:id/members
 */
export interface Member {
  id: string
  organizationId: string
  userId: string
  role: MembershipRole
  createdAt: string
  updatedAt: string
  // Profile data (from JOIN)
  userEmail: string | null
  userFullName: string | null
  userAvatarUrl: string | null
  userBio: string | null
  // CASL roles assigned to this member
  caslRoles: CaslRole[]
}

/**
 * Organization Invitation
 */
export interface Invitation {
  id: string
  email: string
  role: MembershipRole
  status: 'pending' | 'accepted' | 'revoked'
  createdAt: string
  expiresAt: string
}

/**
 * Helper to get display name for a member
 */
export function getMemberDisplayName(member: Member): string {
  return member.userFullName || member.userEmail || 'Unknown'
}

/**
 * Helper to get initials for a member
 */
export function getMemberInitials(member: Member): string {
  const name = member.userFullName || member.userEmail || 'U'
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}
