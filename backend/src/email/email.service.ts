import {
  Injectable,
  Inject,
  Optional,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import {
  EmailProvider,
  SendEmailParams,
  SendTemplateParams,
  SendEmailResult,
} from './interfaces';
import Handlebars from 'handlebars';
import * as fs from 'fs';
import * as path from 'path';

export const EMAIL_PROVIDER = 'EMAIL_PROVIDER';
export const EMAIL_CONFIG = 'EMAIL_CONFIG';

export interface EmailConfig {
  defaultFrom: string;
  templatesPath?: string;
}

/**
 * Email Service
 *
 * Generic email service that works with any EmailProvider implementation.
 * Handles template rendering, email sending, and error handling.
 *
 * @example
 * ```typescript
 * // Inject in your service
 * constructor(private emailService: EmailService) {}
 *
 * // Send email
 * await this.emailService.send({
 *   to: 'user@example.com',
 *   subject: 'Welcome',
 *   html: '<h1>Welcome!</h1>',
 * });
 *
 * // Send template email
 * await this.emailService.sendTemplate({
 *   to: 'user@example.com',
 *   templateId: 'invitation',
 *   templateData: { userName: 'John', inviteLink: 'https://...' },
 * });
 * ```
 */
@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private compiledTemplates: Map<string, HandlebarsTemplateDelegate> =
    new Map();

  constructor(
    @Optional() @Inject(EMAIL_PROVIDER) private provider?: EmailProvider,
    @Optional() @Inject(EMAIL_CONFIG) private config?: EmailConfig,
  ) {
    if (!provider) {
      this.logger.warn(
        'No EmailProvider configured. Email sending will be disabled.',
      );
    }

    if (!config?.defaultFrom) {
      this.logger.warn('No default FROM email configured.');
    }
  }

  /**
   * Send a single email
   *
   * @param params Email parameters
   * @returns Send result with messageId
   */
  async send(params: SendEmailParams): Promise<SendEmailResult> {
    if (!this.provider) {
      throw new BadRequestException(
        'Email provider not configured. Please configure an email provider.',
      );
    }

    const emailParams: SendEmailParams = {
      ...params,
      from: params.from || this.config?.defaultFrom,
    };

    this.logger.log(
      `Sending email to ${Array.isArray(emailParams.to) ? emailParams.to.join(', ') : emailParams.to}`,
    );

    try {
      const result = await this.provider.send(emailParams);
      this.logger.log(`Email sent successfully: ${result.messageId}`);
      return result;
    } catch (error) {
      this.logger.error(`Failed to send email: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Send email using a template
   *
   * Templates are loaded from the configured templates path.
   * Template files should be .hbs (Handlebars) files.
   *
   * @param params Template parameters
   * @returns Send result
   */
  async sendTemplate<T = any>(
    params: SendTemplateParams<T>,
  ): Promise<SendEmailResult> {
    if (!this.provider) {
      throw new BadRequestException(
        'Email provider not configured. Please configure an email provider.',
      );
    }

    // Render template locally using Handlebars
    const html = await this.renderTemplate(
      params.templateId,
      params.templateData,
    );

    // Send as regular email
    return this.send({
      to: params.to,
      from: params.from,
      subject: params.subject || `Notification`, // Default subject
      html,
      cc: params.cc,
      bcc: params.bcc,
      replyTo: params.replyTo,
    });
  }

  /**
   * Render a template using Handlebars
   *
   * @param templateId Template file name (without .hbs extension)
   * @param data Template data
   * @returns Rendered HTML
   */
  private async renderTemplate<T = any>(
    templateId: string,
    data: T,
  ): Promise<string> {
    // Check if template is already compiled
    if (this.compiledTemplates.has(templateId)) {
      const template = this.compiledTemplates.get(templateId);
      if (template) {
        return template(data);
      }
    }

    // Load and compile template
    const templatesPath =
      this.config?.templatesPath ||
      path.join(process.cwd(), 'src', 'email', 'templates');
    const templatePath = path.join(templatesPath, `${templateId}.hbs`);

    if (!fs.existsSync(templatePath)) {
      throw new BadRequestException(
        `Template not found: ${templateId} (looking in ${templatePath})`,
      );
    }

    const templateContent = fs.readFileSync(templatePath, 'utf-8');
    const compiledTemplate = Handlebars.compile(templateContent);

    // Cache compiled template
    this.compiledTemplates.set(templateId, compiledTemplate);

    return compiledTemplate(data);
  }

  /**
   * Verify connection to email provider
   *
   * @returns true if connection is valid
   */
  async verify(): Promise<boolean> {
    if (!this.provider) {
      return false;
    }

    if (!this.provider.verify) {
      this.logger.warn(
        'Email provider does not support verification. Skipping.',
      );
      return true;
    }

    try {
      const result = await this.provider.verify();
      this.logger.log(`Email provider verification: ${result ? 'OK' : 'FAIL'}`);
      return result;
    } catch (error) {
      this.logger.error(
        `Email provider verification failed: ${error.message}`,
        error.stack,
      );
      return false;
    }
  }

  /**
   * Check if email provider is configured
   */
  isConfigured(): boolean {
    return !!this.provider;
  }
}
