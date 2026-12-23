/**
 * Conditional field DTO for frontend consumption
 */
export class ConditionalFieldDto {
  name: string;
  label: string;
  type: 'user-id' | 'string' | 'boolean' | 'date';
  interpolation?: string;
  description?: string;
}

/**
 * Subject metadata DTO for frontend consumption
 */
export class SubjectMetadataDto {
  subject: string;
  label: string;
  description?: string;
  actions: string[];
  conditionalFields: ConditionalFieldDto[];
}

/**
 * Full authorization metadata response
 * This is used by the frontend to populate the rule builder
 */
export class AuthorizationMetadataResponseDto {
  subjects: SubjectMetadataDto[];
  allActions: string[];
}
