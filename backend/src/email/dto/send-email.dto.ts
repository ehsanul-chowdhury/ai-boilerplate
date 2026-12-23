import {
  IsString,
  IsEmail,
  IsOptional,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class EmailAttachmentDto {
  @IsString()
  filename: string;

  @IsString()
  content: string;

  @IsOptional()
  @IsString()
  contentType?: string;

  @IsOptional()
  @IsString()
  encoding?: string;
}

export class SendEmailDto {
  @IsEmail({}, { each: true })
  to: string | string[];

  @IsOptional()
  @IsEmail()
  from?: string;

  @IsString()
  subject: string;

  @IsString()
  html: string;

  @IsOptional()
  @IsString()
  text?: string;

  @IsOptional()
  @IsEmail({}, { each: true })
  cc?: string | string[];

  @IsOptional()
  @IsEmail({}, { each: true })
  bcc?: string | string[];

  @IsOptional()
  @IsEmail()
  replyTo?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EmailAttachmentDto)
  attachments?: EmailAttachmentDto[];
}

export class SendTemplateEmailDto {
  @IsEmail({}, { each: true })
  to: string | string[];

  @IsOptional()
  @IsEmail()
  from?: string;

  @IsString()
  templateId: string;

  @IsOptional()
  templateData?: any;

  @IsOptional()
  @IsString()
  subject?: string;

  @IsOptional()
  @IsEmail({}, { each: true })
  cc?: string | string[];

  @IsOptional()
  @IsEmail({}, { each: true })
  bcc?: string | string[];

  @IsOptional()
  @IsEmail()
  replyTo?: string;
}
