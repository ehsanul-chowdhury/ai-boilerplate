// Tipos espelhando exatamente o backend
export type MembershipRole = 'owner' | 'admin' | 'member';

export type SubscriptionStatus =
	| 'active'
	| 'trialing'
	| 'past_due'
	| 'canceled'
	| 'expired';

export interface OrganizationMember {
	id: string; // membershipId
	userId: string;
	role: MembershipRole;
	userEmail: string;
	userFullName: string | null;
	joinedAt: string; // ISO date string
	customPermissions: string[];
}

export interface OrganizationSubscription {
	id: string;
	status: SubscriptionStatus;
	plan?: {
		name: string;
	};
	currentPeriodStart: string; // ISO date string
	currentPeriodEnd: string;
}

export interface OrganizationDetail {
	id: string;
	name: string;
	slug: string;
	logoUrl: string | null;
	createdAt: string;
	updatedAt: string;
	memberCount: number;
	members: OrganizationMember[];
	subscription?: OrganizationSubscription;
}

export interface OrganizationDetailResponse {
	organization: OrganizationDetail;
}

export interface AvailablePermission {
	id: string;
	name: string;
	description: string;
}
