/**
 * Email Provider Interface
 *
 * Abstract interface for email service providers (Sendgrid, Postmark, AWS SES, etc).
 * Projects implement this interface for their chosen provider.
 */

export interface SendEmailParams {
  to: string | string[];
  from?: string;
  subject: string;
  html: string;
  text?: string;
  cc?: string | string[];
  bcc?: string | string[];
  replyTo?: string;
  attachments?: EmailAttachment[];
}

export interface EmailAttachment {
  filename: string;
  content: string | Buffer;
  contentType?: string;
  encoding?: string;
}

export interface SendTemplateParams<T = any> {
  to: string | string[];
  from?: string;
  templateId: string;
  templateData: T;
  subject?: string;
  cc?: string | string[];
  bcc?: string | string[];
  replyTo?: string;
}

export interface SendEmailResult {
  messageId: string;
  accepted: string[];
  rejected?: string[];
  response?: string;
}

/**
 * Email Provider Interface
 *
 * Implement this interface for your chosen email service provider.
 *
 * @example
 * ```typescript
 * @Injectable()
 * export class SendgridEmailProvider implements EmailProvider {
 *   readonly name = 'sendgrid';
 *
 *   async send(params: SendEmailParams): Promise<SendEmailResult> {
 *     // Sendgrid-specific implementation
 *   }
 * }
 * ```
 */
export abstract class EmailProvider {
  /**
   * Provider name (e.g., 'sendgrid', 'postmark', 'ses')
   */
  abstract readonly name: string;

  /**
   * Send a single email
   */
  abstract send(params: SendEmailParams): Promise<SendEmailResult>;

  /**
   * Send email using a template
   *
   * @param params Template parameters including templateId and templateData
   * @returns Send result with messageId
   */
  abstract sendTemplate<T = any>(
    params: SendTemplateParams<T>,
  ): Promise<SendEmailResult>;

  /**
   * Verify connection to email provider
   *
   * @returns true if connection is valid
   */
  abstract verify?(): Promise<boolean>;
}
