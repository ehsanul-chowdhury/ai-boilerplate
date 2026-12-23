import { Controller, Get, UseGuards } from '@nestjs/common';
import { SupabaseAuthGuard } from '../common/guards/supabase-auth.guard';
import { getOrganizationSubjects, getAllActions } from './subjects/constants';
import { AuthorizationMetadataResponseDto } from './dto';

/**
 * Authorization Controller
 * Provides metadata for building permission rules in the frontend
 */
@Controller('authorization')
@UseGuards(SupabaseAuthGuard)
export class AuthorizationController {
  /**
   * Get authorization metadata (organization-level subjects only)
   * Returns all available subjects, actions per subject, and conditional fields
   *
   * This endpoint is used by the frontend RuleBuilder to dynamically
   * populate dropdowns and options instead of hardcoding values.
   */
  @Get('metadata')
  getMetadata(): AuthorizationMetadataResponseDto {
    const organizationSubjects = getOrganizationSubjects();

    return {
      subjects: organizationSubjects.map((meta) => ({
        subject: meta.subject,
        label: meta.label,
        description: meta.description,
        actions: meta.actions,
        conditionalFields: meta.conditionalFields,
      })),
      allActions: getAllActions(),
    };
  }
}
