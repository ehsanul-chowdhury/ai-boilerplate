import { Injectable, Logger } from '@nestjs/common';
import {
  EmailProvider,
  SendEmailParams,
  SendTemplateParams,
  SendEmailResult,
} from '../interfaces';
import { Resend } from 'resend';

/**
 * Resend Email Provider
 *
 * Simple, modern email provider with generous free tier (100 emails/day).
 * Perfect for development and small projects.
 *
 * Setup:
 * 1. Sign up at https://resend.com
 * 2. Get API key from dashboard
 * 3. Add to .env: RESEND_API_KEY=re_xxx
 *
 * @example
 * ```typescript
 * // app.module.ts
 * EmailModule.forRoot({
 *   provider: new ResendEmailProvider(process.env.RESEND_API_KEY),
 *   config: {
 *     defaultFrom: 'noreply@yourdomain.com',
 *   },
 * })
 * ```
 */
@Injectable()
export class ResendEmailProvider implements EmailProvider {
  readonly name = 'resend';
  private readonly logger = new Logger(ResendEmailProvider.name);
  private resend: Resend;

  constructor(apiKey: string) {
    this.resend = new Resend(apiKey);
  }

  async send(params: SendEmailParams): Promise<SendEmailResult> {
    try {
      const { data, error } = await this.resend.emails.send({
        from: params.from || 'noreply@example.com',
        to: Array.isArray(params.to) ? params.to : [params.to],
        subject: params.subject,
        html: params.html,
        text: params.text,
        cc: params.cc
          ? Array.isArray(params.cc)
            ? params.cc
            : [params.cc]
          : undefined,
        bcc: params.bcc
          ? Array.isArray(params.bcc)
            ? params.bcc
            : [params.bcc]
          : undefined,
        replyTo: params.replyTo,
        attachments: params.attachments?.map((att) => ({
          filename: att.filename,
          content: att.content,
        })),
      });

      if (error) {
        this.logger.error(`Resend error: ${error.message}`, error);
        throw new Error(error.message);
      }

      this.logger.log(`Email sent via Resend: ${data.id}`);

      return {
        messageId: data.id,
        accepted: Array.isArray(params.to) ? params.to : [params.to],
        response: 'Email sent via Resend',
      };
    } catch (error) {
      this.logger.error(`Failed to send email: ${error.message}`, error.stack);
      throw error;
    }
  }

  async sendTemplate<T = any>(
    _params: SendTemplateParams<T>,
  ): Promise<SendEmailResult> {
    // Resend doesn't have built-in templates
    // Use EmailService's Handlebars rendering instead
    this.logger.warn(
      'Resend does not support native templates. Use EmailService.sendTemplate() which renders Handlebars templates.',
    );

    throw new Error(
      'Use EmailService.sendTemplate() instead - it will render the Handlebars template and call send()',
    );
  }

  async verify(): Promise<boolean> {
    try {
      // Resend doesn't have a verify endpoint
      // We'll just check if we can list domains
      await this.resend.domains.list();
      this.logger.log('✅ Resend connection verified');
      return true;
    } catch (error) {
      this.logger.error('❌ Resend verification failed', error);
      return false;
    }
  }
}
