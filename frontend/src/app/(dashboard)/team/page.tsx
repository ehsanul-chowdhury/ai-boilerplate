'use client'

import { useState, useEffect } from 'react'
import { useTranslations } from 'next-intl'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from '@/components/ui/collapsible'
import {
	Users,
	UserPlus,
	Mail,
	Trash2,
	Loader2,
	ChevronDown,
	Shield,
	Check,
	X,
} from 'lucide-react'
import { InviteMemberDialog } from '@/components/team/invite-member-dialog'
import { MemberDetailDialog } from '@/components/team/member-detail-dialog'
import { useOrganization } from '@/providers/organization-provider'
import api from '@/lib/api/client'
import { toast } from 'sonner'
import type { Member, Invitation } from '@/types/member'
import { getMemberDisplayName, getMemberInitials } from '@/types/member'
import { formatRole, getRoleIcon, getRoleColors } from '@/lib/constants/roles'
import { getErrorMessage } from '@/lib/api/errors'
import { NoOrganization } from '@/components/organizations/no-organization'

// Helper to format action for display
function formatAction(action: string | string[]): string {
	const actions = Array.isArray(action) ? action : [action]
	return actions.join(', ')
}

// Helper to format subject for display
function formatSubject(subject: string): string {
	return subject.replace(':', ' › ')
}

export default function TeamPage() {
	const t = useTranslations('team')
	const { currentOrganization } = useOrganization()
	const [members, setMembers] = useState<Member[]>([])
	const [invitations, setInvitations] = useState<Invitation[]>([])
	const [loading, setLoading] = useState(true)
	const [inviteDialogOpen, setInviteDialogOpen] = useState(false)
	const [selectedMember, setSelectedMember] = useState<Member | null>(null)
	const [expandedRoles, setExpandedRoles] = useState<Record<string, boolean>>({})

	const loadData = async () => {
		if (!currentOrganization) return

		try {
			setLoading(true)
			const [membersRes, invitationsRes] = await Promise.all([
				api.get(`/organizations/${currentOrganization.id}/members`),
				api.get(`/organizations/${currentOrganization.id}/invitations`),
			])

			setMembers(membersRes.data.members || [])
			setInvitations(Array.isArray(invitationsRes.data) ? invitationsRes.data : [])
		} catch (error) {
			console.error('Error loading team data:', error)
			toast.error(t('errors.loadingError'))
		} finally {
			setLoading(false)
		}
	}

	useEffect(() => {
		if (currentOrganization) {
			loadData()
		}
	}, [currentOrganization])

	const handleInviteSuccess = () => {
		setInviteDialogOpen(false)
		loadData()
		toast.success(t('actions.invitationSent'))
	}

	const handleRevokeInvitation = async (invitationId: string) => {
		if (!currentOrganization) return
		if (!confirm(t('actions.confirmRevoke'))) return

		try {
			await api.delete(
				`/organizations/${currentOrganization.id}/invitations/${invitationId}`,
			)
			toast.success(t('actions.invitationRevoked'))
			loadData()
		} catch (error: unknown) {
			console.error('Error revoking invitation:', error)
			toast.error(getErrorMessage(error, t('errors.revokeError')))
		}
	}

	const handleRemoveMember = async (memberId: string) => {
		if (!currentOrganization) return

		try {
			await api.delete(
				`/organizations/${currentOrganization.id}/members/${memberId}`,
			)
			toast.success(t('actions.memberRemoved'))
			loadData()
		} catch (error: unknown) {
			console.error('Error removing member:', error)
			toast.error(getErrorMessage(error, t('errors.removeError')))
		}
	}

	if (!currentOrganization) {
		return <NoOrganization />
	}

	return (
		<div className='space-y-6'>
			<div className='flex items-center justify-between'>
				<div>
					<h1 className='text-3xl font-bold tracking-tight'>{t('title')}</h1>
					<p className='text-muted-foreground'>
						{t('description')}
					</p>
				</div>
				<Button onClick={() => setInviteDialogOpen(true)}>
					<UserPlus className='mr-2 h-4 w-4' />
					{t('inviteMember')}
				</Button>
			</div>

			{/* Members */}
			<Card>
				<CardHeader>
					<CardTitle className='flex items-center gap-2'>
						<Users className='h-5 w-5' />
						{t('members.count', { count: members.length })}
					</CardTitle>
					<CardDescription>
						{t('members.activeMembers', { orgName: currentOrganization.name })}
					</CardDescription>
				</CardHeader>
				<CardContent>
					{loading ? (
						<div className='flex items-center justify-center py-8'>
							<Loader2 className='h-6 w-6 animate-spin text-muted-foreground' />
						</div>
					) : members.length === 0 ? (
						<div className='text-center py-8 text-muted-foreground'>
							{t('members.empty')}
						</div>
					) : (
						<div className='space-y-3'>
							{members.map((member) => {
								const displayName = getMemberDisplayName(member)
								const initials = getMemberInitials(member)
								const RoleIcon = getRoleIcon(member.role)
								const roleColors = getRoleColors(member.role)
								const hasCaslRoles = member.caslRoles && member.caslRoles.length > 0

								return (
									<div
										key={member.id}
										className='border rounded-lg overflow-hidden'
									>
										{/* Member Header */}
										<div
											className='flex items-center justify-between p-4 hover:bg-accent/50 transition-colors cursor-pointer'
											onClick={() => setSelectedMember(member)}
										>
											<div className='flex items-center gap-4'>
												<Avatar className='h-10 w-10'>
													<AvatarImage src={member.userAvatarUrl || undefined} />
													<AvatarFallback>{initials}</AvatarFallback>
												</Avatar>
												<div>
													<p className='font-medium'>{displayName}</p>
													<p className='text-sm text-muted-foreground'>
														{member.userEmail || t('members.emailNotAvailable')}
													</p>
												</div>
											</div>
											<div className='flex items-center gap-3'>
												<Badge variant='outline' className={roleColors}>
													<RoleIcon className='h-3 w-3 mr-1' />
													{formatRole(member.role)}
												</Badge>
												{member.role !== 'owner' && (
													<Button
														variant='ghost'
														size='sm'
														onClick={(e) => {
															e.stopPropagation()
															if (confirm(t('actions.confirmRemove'))) {
																handleRemoveMember(member.id)
															}
														}}
													>
														<Trash2 className='h-4 w-4 text-destructive' />
													</Button>
												)}
											</div>
										</div>

										{/* CASL Roles Section */}
										{hasCaslRoles && (
											<div className='border-t bg-muted/30 px-4 py-3'>
												<p className='text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1'>
													<Shield className='h-3 w-3' />
													{t('members.assignedRoles')}
												</p>
												<div className='flex flex-wrap gap-2'>
													{member.caslRoles.map((caslRole) => {
														const roleKey = `${member.id}-${caslRole.id}`
														const isExpanded = expandedRoles[roleKey]

														return (
															<Collapsible
																key={caslRole.id}
																open={isExpanded}
																onOpenChange={(open) =>
																	setExpandedRoles((prev) => ({
																		...prev,
																		[roleKey]: open,
																	}))
																}
															>
																<CollapsibleTrigger asChild>
																	<Badge
																		variant='secondary'
																		className='cursor-pointer hover:bg-secondary/80 transition-colors'
																		onClick={(e) => e.stopPropagation()}
																	>
																		{caslRole.label}
																		<ChevronDown
																			className={`ml-1 h-3 w-3 transition-transform ${
																				isExpanded ? 'rotate-180' : ''
																			}`}
																		/>
																	</Badge>
																</CollapsibleTrigger>
																<CollapsibleContent className='mt-2'>
																	<div
																		className='bg-background border rounded-md p-3 text-xs space-y-2'
																		onClick={(e) => e.stopPropagation()}
																	>
																		{caslRole.description && (
																			<p className='text-muted-foreground italic'>
																				{caslRole.description}
																			</p>
																		)}
																		<p className='font-medium'>{t('members.permissions')}</p>
																		<ul className='space-y-1'>
																			{caslRole.rules.map((rule, idx) => (
																				<li
																					key={idx}
																					className='flex items-start gap-2'
																				>
																					{rule.inverted ? (
																						<X className='h-3 w-3 text-destructive mt-0.5 flex-shrink-0' />
																					) : (
																						<Check className='h-3 w-3 text-green-600 mt-0.5 flex-shrink-0' />
																					)}
																					<span>
																						<span className='font-medium'>
																							{formatAction(rule.action)}
																						</span>{' '}
																						{t('members.inSubject', { subject: formatSubject(rule.subject) })}
																						{rule.fields && (
																							<span className='text-muted-foreground'>
																								{' '}
																								{t('members.inFields', { fields: rule.fields.join(', ') })}
																							</span>
																						)}
																					</span>
																				</li>
																			))}
																		</ul>
																	</div>
																</CollapsibleContent>
															</Collapsible>
														)
													})}
												</div>
											</div>
										)}

										{/* No CASL roles message for non-owners */}
										{!hasCaslRoles && member.role !== 'owner' && (
											<div className='border-t bg-muted/30 px-4 py-2'>
												<p className='text-xs text-muted-foreground flex items-center gap-1'>
													<Shield className='h-3 w-3' />
													{t('members.noSpecificRoles')}
												</p>
											</div>
										)}
									</div>
								)
							})}
						</div>
					)}
				</CardContent>
			</Card>

			{/* Pending Invitations */}
			{invitations.length > 0 && (
				<Card>
					<CardHeader>
						<CardTitle className='flex items-center gap-2'>
							<Mail className='h-5 w-5' />
							{t('invitations.count', { count: invitations.length })}
						</CardTitle>
						<CardDescription>
							{t('invitations.description')}
						</CardDescription>
					</CardHeader>
					<CardContent>
						<div className='space-y-3'>
							{invitations.map((invitation) => {
								const RoleIcon = getRoleIcon(invitation.role)
								const roleColors = getRoleColors(invitation.role)

								return (
									<div
										key={invitation.id}
										className='flex items-center justify-between p-4 border rounded-lg bg-muted/30'
									>
										<div className='flex items-center gap-4'>
											<div className='h-10 w-10 rounded-full bg-muted flex items-center justify-center'>
												<Mail className='h-5 w-5 text-muted-foreground' />
											</div>
											<div>
												<p className='font-medium'>{invitation.email}</p>
												<p className='text-sm text-muted-foreground'>
													{t('invitations.invitedOn', {
														date: new Date(invitation.createdAt).toLocaleDateString('en-US')
													})}
												</p>
											</div>
										</div>
										<div className='flex items-center gap-3'>
											<Badge variant='outline' className={roleColors}>
												<RoleIcon className='h-3 w-3 mr-1' />
												{formatRole(invitation.role)}
											</Badge>
											<Badge variant='secondary'>{t('invitations.pending')}</Badge>
											<Button
												variant='ghost'
												size='sm'
												onClick={() => handleRevokeInvitation(invitation.id)}
											>
												<Trash2 className='h-4 w-4 text-destructive' />
											</Button>
										</div>
									</div>
								)
							})}
						</div>
					</CardContent>
				</Card>
			)}

			{/* Dialogs */}
			<InviteMemberDialog
				open={inviteDialogOpen}
				onOpenChange={setInviteDialogOpen}
				organizationId={currentOrganization.id}
				onSuccess={handleInviteSuccess}
			/>

			<MemberDetailDialog
				member={selectedMember}
				open={!!selectedMember}
				onClose={() => setSelectedMember(null)}
				onRemove={handleRemoveMember}
				canRemove={true}
			/>
		</div>
	)
}
