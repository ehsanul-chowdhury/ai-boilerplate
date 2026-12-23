import {
  Injectable,
  Inject,
  NotFoundException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { eq, and, isNull } from 'drizzle-orm';
import { randomBytes } from 'crypto';
import { DRIZZLE_TOKEN } from '../../database/drizzle.provider';
import type { DrizzleDB } from '../../database/drizzle.provider';
import {
  organizationInvitations,
  organizationMemberships,
  organizations,
  profiles,
  MembershipRole,
  membershipRoles,
  roles,
} from '../../database/schema';
import { EmailService } from '../../email/email.service';

/**
 * Invitations Service
 * Manages organization invitations
 */
@Injectable()
export class InvitationsService {
  private readonly logger = new Logger(InvitationsService.name);

  constructor(
    @Inject(DRIZZLE_TOKEN) private db: DrizzleDB,
    private readonly emailService: EmailService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Create an invitation
   * Only admins and owners can invite
   */
  async create(
    organizationId: string,
    email: string,
    role: MembershipRole,
    invitedBy: string,
  ) {
    // Check if invitation already exists
    const existing = await this.db.query.organizationInvitations.findFirst({
      where: and(
        eq(organizationInvitations.organizationId, organizationId),
        eq(organizationInvitations.email, email),
        isNull(organizationInvitations.acceptedAt),
      ),
    });

    if (existing) {
      throw new ConflictException('Invitation already sent to this email');
    }

    // Generate unique token
    const token = randomBytes(32).toString('hex');

    // Set expiration (7 days from now)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    // Create invitation
    const [invitation] = await this.db
      .insert(organizationInvitations)
      .values({
        organizationId,
        email,
        role,
        invitedBy,
        token,
        expiresAt,
      })
      .returning();

    // Send invitation email (async, don't block invitation creation)
    this.sendInvitationEmail({
      email,
      token,
      organizationId,
      invitedBy,
      role,
      expiresAt,
    }).catch((error) => {
      this.logger.error(`Failed to send invitation email to ${email}`, error);
    });

    return invitation;
  }

  /**
   * Get all pending invitations for an organization
   */
  async findAll(organizationId: string) {
    return this.db.query.organizationInvitations.findMany({
      where: and(
        eq(organizationInvitations.organizationId, organizationId),
        isNull(organizationInvitations.acceptedAt),
      ),
    });
  }

  /**
   * Get invitation by token
   * Returns invitation details including organization name for display
   */
  async findByToken(token: string) {
    const invitation = await this.db.query.organizationInvitations.findFirst({
      where: eq(organizationInvitations.token, token),
    });

    if (!invitation) {
      throw new NotFoundException('Invitation not found');
    }

    // Check if already accepted
    if (invitation.acceptedAt) {
      throw new BadRequestException('Invitation already accepted');
    }

    // Check if expired
    if (new Date() > invitation.expiresAt) {
      throw new BadRequestException('Invitation expired');
    }

    // Fetch organization name for display
    const org = await this.db.query.organizations.findFirst({
      where: eq(organizations.id, invitation.organizationId),
      columns: { name: true },
    });

    return {
      ...invitation,
      organizationName: org?.name,
    };
  }

  /**
   * Accept an invitation
   * Creates membership, assigns CASL role, and marks invitation as accepted
   */
  async accept(token: string, userId: string, userEmail: string) {
    const invitation = await this.findByToken(token);

    // The invitation is only valid for the address it was sent to
    if (
      invitation.email.trim().toLowerCase() !== userEmail.trim().toLowerCase()
    ) {
      throw new ForbiddenException(
        'This invitation was sent to a different email address',
      );
    }

    // Check if user is already a member
    const existing = await this.db.query.organizationMemberships.findFirst({
      where: and(
        eq(organizationMemberships.organizationId, invitation.organizationId),
        eq(organizationMemberships.userId, userId),
      ),
    });

    if (existing) {
      throw new ConflictException(
        'You are already a member of this organization',
      );
    }

    // Create membership
    const [membership] = await this.db
      .insert(organizationMemberships)
      .values({
        organizationId: invitation.organizationId,
        userId,
        role: invitation.role,
      })
      .returning();

    // Each membership role maps to exactly one seeded system role
    const systemRoleLabels: Record<string, string> = {
      owner: 'Default Owner',
      admin: 'Default Admin',
      member: 'Team Member',
    };
    const roleLabel =
      systemRoleLabels[invitation.role] ?? systemRoleLabels.member;

    const defaultRole = await this.db
      .select({ roleId: roles.id })
      .from(roles)
      .where(
        and(
          eq(roles.label, roleLabel),
          eq(roles.isSystem, true),
          isNull(roles.organizationId),
        ),
      )
      .limit(1);

    if (defaultRole.length > 0) {
      // Assign the default CASL role to the membership
      await this.db.insert(membershipRoles).values({
        membershipId: membership.id,
        roleId: defaultRole[0].roleId,
      });
      this.logger.log(
        `Assigned ${roleLabel} role to membership ${membership.id}`,
      );
    } else {
      this.logger.warn(
        `System role "${roleLabel}" not found (run the database seed). Membership created without CASL role.`,
      );
    }

    // Mark invitation as accepted
    await this.db
      .update(organizationInvitations)
      .set({ acceptedAt: new Date() })
      .where(eq(organizationInvitations.id, invitation.id));

    return { message: 'Invitation accepted successfully' };
  }

  /**
   * Revoke (delete) an invitation
   * Only admins and owners can revoke
   */
  async revoke(invitationId: string) {
    const invitation = await this.db.query.organizationInvitations.findFirst({
      where: eq(organizationInvitations.id, invitationId),
    });

    if (!invitation) {
      throw new NotFoundException('Invitation not found');
    }

    await this.db
      .delete(organizationInvitations)
      .where(eq(organizationInvitations.id, invitationId));

    return { message: 'Invitation revoked successfully' };
  }

  /**
   * Send invitation email
   * Private method to send invitation email with organization and inviter details
   */
  private async sendInvitationEmail(params: {
    email: string;
    token: string;
    organizationId: string;
    invitedBy: string;
    role: MembershipRole;
    expiresAt: Date;
  }) {
    const { email, token, organizationId, invitedBy, role, expiresAt } = params;

    // Fetch organization name
    const org = await this.db.query.organizations.findFirst({
      where: eq(organizations.id, organizationId),
      columns: { name: true },
    });

    // Fetch inviter profile
    const inviter = await this.db.query.profiles.findFirst({
      where: eq(profiles.id, invitedBy),
      columns: { fullName: true, email: true },
    });

    // Build invite link
    const frontendUrl =
      this.configService.get('FRONTEND_URL') || 'http://localhost:3000';
    const inviteLink = `${frontendUrl}/accept-invite/${token}`;
    const appName = this.configService.get('APP_NAME') || 'SaaS App';

    // Check if email service is configured
    if (!this.emailService.isConfigured()) {
      this.logger.warn(
        `Email provider not configured. Invitation link for ${email}: ${inviteLink}`,
      );
      return;
    }

    // Send invitation email
    await this.emailService.sendTemplate({
      to: email,
      subject: `You've been invited to join ${org?.name || 'an organization'}`,
      templateId: 'invitation',
      templateData: {
        inviterName: inviter?.fullName || inviter?.email || 'Someone',
        organizationName: org?.name || 'an organization',
        role,
        inviteLink,
        expiresAt: expiresAt.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        }),
        appName,
      },
    });

    this.logger.log(`Invitation email sent to ${email}`);
  }
}
