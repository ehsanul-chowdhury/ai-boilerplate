import { Crown, ShieldCheck, User, LucideIcon } from 'lucide-react'

export type MembershipRole = 'owner' | 'admin' | 'member'

export const ROLE_LABELS: Record<MembershipRole, string> = {
  owner: 'Owner',
  admin: 'Admin',
  member: 'Member',
}

export const ROLE_ICONS: Record<MembershipRole, LucideIcon> = {
  owner: Crown,
  admin: ShieldCheck,
  member: User,
}

export const ROLE_COLORS: Record<MembershipRole, string> = {
  owner: 'bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-800',
  admin: 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800',
  member: 'bg-gray-100 text-gray-800 border-gray-300 dark:bg-gray-800/30 dark:text-gray-400 dark:border-gray-700',
}

export const ROLE_BADGE_VARIANTS: Record<MembershipRole, 'default' | 'secondary' | 'outline'> = {
  owner: 'default',
  admin: 'secondary',
  member: 'outline',
}

/**
 * Format a role string to a display-friendly label
 * Falls back to capitalizing the first letter if role is unknown
 */
export function formatRole(role: string): string {
  if (role in ROLE_LABELS) {
    return ROLE_LABELS[role as MembershipRole]
  }
  return role.charAt(0).toUpperCase() + role.slice(1)
}

/**
 * Get the icon component for a role
 */
export function getRoleIcon(role: string): LucideIcon {
  if (role in ROLE_ICONS) {
    return ROLE_ICONS[role as MembershipRole]
  }
  return User
}

/**
 * Get the color classes for a role badge
 */
export function getRoleColors(role: string): string {
  if (role in ROLE_COLORS) {
    return ROLE_COLORS[role as MembershipRole]
  }
  return ROLE_COLORS.member
}
