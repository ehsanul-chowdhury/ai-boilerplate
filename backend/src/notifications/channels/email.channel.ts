import { Injectable, Logger, Optional } from '@nestjs/common';
import {
  NotificationChannel,
  SendNotificationParams,
  SendNotificationResult,
} from '../interfaces';
import { EmailService } from '../../email/email.service';

/**
 * Email Notification Channel
 *
 * Sends notifications via email using the EmailService.
 * Requires EmailService to be configured with an email provider.
 *
 * Projects can customize email templates for different notification types.
 */
@Injectable()
export class EmailChannel implements NotificationChannel {
  readonly name = 'email';
  private readonly logger = new Logger(EmailChannel.name);

  constructor(@Optional() private emailService?: EmailService) {
    if (!emailService) {
      this.logger.warn(
        'EmailService not configured. Email notifications will be disabled.',
      );
    }
  }

  async send(params: SendNotificationParams): Promise<SendNotificationResult> {
    if (!this.emailService || !this.emailService.isConfigured()) {
      this.logger.warn(
        'EmailService not configured. Skipping email notification.',
      );
      return {
        success: false,
        error: 'Email service not configured',
      };
    }

    try {
      // Get user email from metadata or fetch from database
      const userEmail = params.metadata?.userEmail;

      if (!userEmail) {
        this.logger.warn(
          `No email address found for user ${params.userId}. Skipping email notification.`,
        );
        return {
          success: false,
          error: 'No email address provided',
        };
      }

      // Send email
      // Projects can customize this to use templates based on notification type
      const result = await this.emailService.send({
        to: userEmail,
        subject: params.title,
        html: this.buildEmailHtml(params),
      });

      this.logger.log(
        `Email notification sent to ${userEmail}: ${result.messageId}`,
      );

      return {
        success: true,
        messageId: result.messageId,
      };
    } catch (error) {
      this.logger.error(
        `Failed to send email notification: ${error.message}`,
        error.stack,
      );
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Build simple HTML email from notification params
   *
   * Projects should override this to use custom templates.
   */
  private buildEmailHtml(params: SendNotificationParams): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
          }
          .header {
            background-color: #4F46E5;
            color: white;
            padding: 20px;
            text-align: center;
            border-radius: 8px 8px 0 0;
          }
          .content {
            background-color: #f9fafb;
            padding: 30px 20px;
            border-radius: 0 0 8px 8px;
          }
          .footer {
            text-align: center;
            margin-top: 30px;
            color: #6b7280;
            font-size: 14px;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h2>${params.title}</h2>
        </div>
        <div class="content">
          <p>${params.message}</p>
          ${params.metadata?.link ? `<p><a href="${params.metadata.link}" style="color: #4F46E5;">View Details</a></p>` : ''}
        </div>
        <div class="footer">
          <p>This is an automated notification. Please do not reply to this email.</p>
        </div>
      </body>
      </html>
    `;
  }

  async isAvailable(): Promise<boolean> {
    if (!this.emailService) {
      return false;
    }
    return this.emailService.isConfigured();
  }
}
