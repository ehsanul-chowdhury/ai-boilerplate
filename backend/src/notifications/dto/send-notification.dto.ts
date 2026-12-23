import {
  IsString,
  IsOptional,
  IsArray,
  IsObject,
  IsUUID,
} from 'class-validator';

export class SendNotificationDto {
  @IsUUID()
  userId: string;

  @IsOptional()
  @IsUUID()
  organizationId?: string;

  @IsString()
  type: string;

  @IsString()
  title: string;

  @IsString()
  message: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  channels?: string[];
}

export class UpdatePreferenceDto {
  @IsString()
  notificationType: string;

  @IsString()
  channel: string;

  @IsString()
  enabled: string; // 'true' or 'false' from query params
}
