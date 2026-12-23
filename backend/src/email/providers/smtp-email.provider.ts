import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { Transporter } from 'nodemailer';
import {
  EmailProvider,
  SendEmailParams,
  SendEmailResult,
  SendTemplateParams,
} from '../interfaces';

export interface SmtpConfig {
  host: string;
  port: number;
  secure?: boolean;
  auth?: {
    user: string;
    pass: string;
  };
}

/**
 * SMTP Email Provider
 *
 * Generic SMTP email provider using nodemailer.
 * Works with any SMTP server including:
 * - Supabase Inbucket (local development)
 * - Gmail
 * - SendGrid SMTP
 * - Mailgun SMTP
 * - etc.
 *
 * @example
 * ```typescript
 * // For Supabase local Inbucket
 * const provider = new SmtpEmailProvider({
 *   host: 'localhost',
 *   port: 54325,
 *   secure: false,
 * });
 * ```
 */
@Injectable()
export class SmtpEmailProvider extends EmailProvider {
  readonly name = 'smtp';
  private readonly logger = new Logger(SmtpEmailProvider.name);
  private transporter: Transporter;

  constructor(private config: SmtpConfig) {
    super();
    this.transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure ?? false,
      auth: config.auth,
      tls: {
        rejectUnauthorized: false, // For local development
      },
    });

    this.logger.log(
      `SMTP Email Provider initialized: ${config.host}:${config.port}`,
    );
  }

  async send(params: SendEmailParams): Promise<SendEmailResult> {
    try {
      const info = await this.transporter.sendMail({
        from: params.from,
        to: Array.isArray(params.to) ? params.to.join(', ') : params.to,
        cc: params.cc,
        bcc: params.bcc,
        replyTo: params.replyTo,
        subject: params.subject,
        text: params.text,
        html: params.html,
      });

      this.logger.log(`Email sent successfully: ${info.messageId}`);

      const recipients = Array.isArray(params.to) ? params.to : [params.to];

      return {
        messageId: info.messageId,
        accepted: recipients,
        rejected: [],
        response: info.response,
      };
    } catch (error) {
      this.logger.error(`Failed to send email: ${error.message}`, error.stack);
      throw error;
    }
  }

  async sendTemplate<T = any>(
    _params: SendTemplateParams<T>,
  ): Promise<SendEmailResult> {
    // SMTP doesn't have native template support
    // This should be handled by EmailService which renders templates locally
    throw new Error(
      'SMTP provider does not support templates directly. Use EmailService.sendTemplate() instead.',
    );
  }

  async verify(): Promise<boolean> {
    try {
      await this.transporter.verify();
      this.logger.log('SMTP connection verified successfully');
      return true;
    } catch (error) {
      this.logger.error(
        `SMTP connection verification failed: ${error.message}`,
        error.stack,
      );
      return false;
    }
  }
}
