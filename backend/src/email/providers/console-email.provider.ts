import { Injectable, Logger } from '@nestjs/common';
import {
  EmailProvider,
  SendEmailParams,
  SendTemplateParams,
  SendEmailResult,
} from '../interfaces';

/**
 * Console Email Provider
 *
 * Development email provider that logs emails to the console
 * instead of actually sending them.
 *
 * Useful for local development and testing without needing
 * to configure a real email service provider.
 *
 * @example
 * ```typescript
 * // In app.module.ts (development only)
 * EmailModule.forRoot({
 *   provider: new ConsoleEmailProvider(),
 *   config: {
 *     defaultFrom: 'noreply@example.com',
 *   },
 * })
 * ```
 */
@Injectable()
export class ConsoleEmailProvider implements EmailProvider {
  readonly name = 'console';
  private readonly logger = new Logger(ConsoleEmailProvider.name);

  async send(params: SendEmailParams): Promise<SendEmailResult> {
    const messageId = `console-${Date.now()}-${Math.random().toString(36).substring(7)}`;

    this.logger.log('\n' + '='.repeat(80));
    this.logger.log('📧 EMAIL (Console Provider)');
    this.logger.log('='.repeat(80));
    this.logger.log(`From: ${params.from || 'not set'}`);
    this.logger.log(
      `To: ${Array.isArray(params.to) ? params.to.join(', ') : params.to}`,
    );

    if (params.cc) {
      this.logger.log(
        `CC: ${Array.isArray(params.cc) ? params.cc.join(', ') : params.cc}`,
      );
    }

    if (params.bcc) {
      this.logger.log(
        `BCC: ${Array.isArray(params.bcc) ? params.bcc.join(', ') : params.bcc}`,
      );
    }

    if (params.replyTo) {
      this.logger.log(`Reply-To: ${params.replyTo}`);
    }

    this.logger.log(`Subject: ${params.subject}`);
    this.logger.log('-'.repeat(80));

    if (params.text) {
      this.logger.log('Text Content:');
      this.logger.log(params.text);
      this.logger.log('-'.repeat(80));
    }

    this.logger.log('HTML Content:');
    this.logger.log(params.html);

    if (params.attachments && params.attachments.length > 0) {
      this.logger.log('-'.repeat(80));
      this.logger.log('Attachments:');
      params.attachments.forEach((attachment, index) => {
        this.logger.log(
          `  ${index + 1}. ${attachment.filename} (${attachment.contentType || 'unknown type'})`,
        );
      });
    }

    this.logger.log('='.repeat(80) + '\n');

    const to = Array.isArray(params.to) ? params.to : [params.to];

    return {
      messageId,
      accepted: to,
      rejected: [],
      response: 'Email logged to console',
    };
  }

  async sendTemplate<T = any>(
    params: SendTemplateParams<T>,
  ): Promise<SendEmailResult> {
    const messageId = `console-${Date.now()}-${Math.random().toString(36).substring(7)}`;

    this.logger.log('\n' + '='.repeat(80));
    this.logger.log('📧 EMAIL TEMPLATE (Console Provider)');
    this.logger.log('='.repeat(80));
    this.logger.log(`From: ${params.from || 'not set'}`);
    this.logger.log(
      `To: ${Array.isArray(params.to) ? params.to.join(', ') : params.to}`,
    );

    if (params.subject) {
      this.logger.log(`Subject: ${params.subject}`);
    }

    this.logger.log(`Template ID: ${params.templateId}`);
    this.logger.log('-'.repeat(80));
    this.logger.log('Template Data:');
    this.logger.log(JSON.stringify(params.templateData, null, 2));
    this.logger.log('='.repeat(80) + '\n');

    const to = Array.isArray(params.to) ? params.to : [params.to];

    return {
      messageId,
      accepted: to,
      rejected: [],
      response: 'Email template logged to console',
    };
  }

  async verify(): Promise<boolean> {
    this.logger.log('✅ Console email provider is always ready');
    return true;
  }
}
