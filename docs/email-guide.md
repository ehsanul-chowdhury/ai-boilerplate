### Email Abstraction Guide

## Overview

The email system provides a **provider-agnostic** abstraction for sending emails. The boilerplate includes the email service, template rendering engine, and interfaces, but delegates actual email sending to external providers (Sendgrid, Postmark, AWS SES, etc).

**Key Principles:**
- ✅ Generic abstraction (works with any email provider)
- ✅ Provider swapping (easy to change from Sendgrid to Postmark, etc)
- ✅ Template rendering with Handlebars
- ✅ Type-safe email sending
- ✅ Development mode (console provider)

## How It Works

```
┌─────────────────┐
│  Your Service   │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  EmailService   │ ← Generic (in boilerplate)
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ EmailProvider   │ ← Interface (in boilerplate)
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   Sendgrid      │ ← Implementation (project-specific)
│   Postmark      │
│   AWS SES       │
│   Console       │
└─────────────────┘
```

## Quick Start

### 1. Development Mode (Console Provider)

For local development, use the built-in console provider that logs emails instead of sending them:

```typescript
// app.module.ts
import { EmailModule } from './email/email.module';
import { ConsoleEmailProvider } from './email/providers';

@Module({
  imports: [
    EmailModule.forRoot({
      provider: new ConsoleEmailProvider(),
      config: {
        defaultFrom: 'noreply@example.com',
      },
      isGlobal: true, // Makes EmailService available everywhere
    }),
  ],
})
export class AppModule {}
```

### 2. Send Your First Email

```typescript
import { Injectable } from '@nestjs/common';
import { EmailService } from './email/email.service';

@Injectable()
export class UsersService {
  constructor(private emailService: EmailService) {}

  async sendWelcomeEmail(user: User) {
    await this.emailService.send({
      to: user.email,
      subject: 'Welcome to our app!',
      html: '<h1>Welcome!</h1><p>Thanks for signing up.</p>',
    });
  }
}
```

### 3. Send Template Emails

```typescript
async sendInvitation(invitation: Invitation) {
  await this.emailService.sendTemplate({
    to: invitation.email,
    subject: `You've been invited to ${invitation.organizationName}`,
    templateId: 'invitation',
    templateData: {
      inviterName: invitation.inviterName,
      organizationName: invitation.organizationName,
      role: invitation.role,
      inviteLink: `https://app.example.com/accept/${invitation.token}`,
      expiresAt: invitation.expiresAt.toLocaleDateString(),
      appName: 'My SaaS App',
    },
  });
}
```

## Email Templates

Templates are stored in `src/email/templates/` as `.hbs` (Handlebars) files.

### Built-in Templates

The boilerplate includes example templates:

**1. `invitation.hbs`** - Invite users to organizations
```typescript
templateData: {
  inviterName: string;
  organizationName: string;
  role: string;
  inviteLink: string;
  expiresAt: string;
  appName: string;
}
```

**2. `password-reset.hbs`** - Password reset emails
```typescript
templateData: {
  userName: string;
  resetLink: string;
  expiresInMinutes: number;
  appName: string;
}
```

**3. `welcome.hbs`** - Welcome new users
```typescript
templateData: {
  userName: string;
  trialDays?: number;
  nextSteps: string[];
  dashboardLink: string;
  helpCenterLink: string;
  appName: string;
}
```

### Creating Custom Templates

1. Create a new `.hbs` file in `src/email/templates/`
2. Use Handlebars syntax for dynamic content
3. Reference it by filename (without .hbs extension)

**Example: `src/email/templates/trial-expiring.hbs`**
```handlebars
<!DOCTYPE html>
<html>
<body>
  <h1>Your trial is expiring soon</h1>
  <p>Hi {{userName}},</p>
  <p>Your trial ends in {{daysRemaining}} days.</p>
  <a href="{{upgradeLink}}">Upgrade Now</a>
</body>
</html>
```

**Usage:**
```typescript
await this.emailService.sendTemplate({
  to: user.email,
  subject: 'Your trial is expiring soon',
  templateId: 'trial-expiring',
  templateData: {
    userName: user.name,
    daysRemaining: 3,
    upgradeLink: 'https://app.example.com/upgrade',
  },
});
```

## Implementing Email Providers

### Step 1: Install Provider SDK

```bash
# Sendgrid
npm install @sendgrid/mail

# Postmark
npm install postmark

# AWS SES
npm install @aws-sdk/client-ses
```

### Step 2: Implement EmailProvider Interface

**Example: Sendgrid Provider**

```typescript
// src/email/providers/sendgrid-email.provider.ts
import { Injectable, Logger } from '@nestjs/common';
import { EmailProvider, SendEmailParams, SendEmailResult } from '../interfaces';
import * as sgMail from '@sendgrid/mail';

@Injectable()
export class SendgridEmailProvider implements EmailProvider {
  readonly name = 'sendgrid';
  private readonly logger = new Logger(SendgridEmailProvider.name);

  constructor(private apiKey: string) {
    sgMail.setApiKey(apiKey);
  }

  async send(params: SendEmailParams): Promise<SendEmailResult> {
    const msg = {
      to: params.to,
      from: params.from,
      subject: params.subject,
      html: params.html,
      text: params.text,
      cc: params.cc,
      bcc: params.bcc,
      replyTo: params.replyTo,
      attachments: params.attachments?.map((att) => ({
        filename: att.filename,
        content: att.content,
        type: att.contentType,
        disposition: 'attachment',
      })),
    };

    try {
      const [response] = await sgMail.send(msg);

      return {
        messageId: response.headers['x-message-id'],
        accepted: Array.isArray(params.to) ? params.to : [params.to],
        response: 'Email sent via Sendgrid',
      };
    } catch (error) {
      this.logger.error(`Sendgrid error: ${error.message}`, error.stack);
      throw error;
    }
  }

  async sendTemplate<T = any>(params: SendTemplateParams<T>): Promise<SendEmailResult> {
    // Sendgrid uses dynamic templates
    const msg = {
      to: params.to,
      from: params.from,
      templateId: params.templateId, // Sendgrid template ID
      dynamicTemplateData: params.templateData,
      subject: params.subject,
    };

    const [response] = await sgMail.send(msg as any);

    return {
      messageId: response.headers['x-message-id'],
      accepted: Array.isArray(params.to) ? params.to : [params.to],
      response: 'Template email sent via Sendgrid',
    };
  }

  async verify(): Promise<boolean> {
    // Sendgrid doesn't have a verify endpoint, assume configured correctly
    return true;
  }
}
```

### Step 3: Configure in AppModule

**Option A: Synchronous (hardcoded)**
```typescript
import { SendgridEmailProvider } from './email/providers/sendgrid-email.provider';

@Module({
  imports: [
    EmailModule.forRoot({
      provider: new SendgridEmailProvider(process.env.SENDGRID_API_KEY),
      config: {
        defaultFrom: 'noreply@example.com',
      },
      isGlobal: true,
    }),
  ],
})
export class AppModule {}
```

**Option B: Asynchronous (from ConfigService)**
```typescript
import { ConfigModule, ConfigService } from '@nestjs/config';

@Module({
  imports: [
    ConfigModule.forRoot(),
    EmailModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => ({
        provider: new SendgridEmailProvider(
          configService.get('SENDGRID_API_KEY'),
        ),
        config: {
          defaultFrom: configService.get('EMAIL_FROM'),
        },
      }),
      isGlobal: true,
    }),
  ],
})
export class AppModule {}
```

## Provider Examples

### Postmark Provider

```typescript
import { Injectable } from '@nestjs/common';
import * as postmark from 'postmark';
import { EmailProvider, SendEmailParams, SendEmailResult } from '../interfaces';

@Injectable()
export class PostmarkEmailProvider implements EmailProvider {
  readonly name = 'postmark';
  private client: postmark.ServerClient;

  constructor(serverToken: string) {
    this.client = new postmark.ServerClient(serverToken);
  }

  async send(params: SendEmailParams): Promise<SendEmailResult> {
    const response = await this.client.sendEmail({
      From: params.from,
      To: Array.isArray(params.to) ? params.to.join(', ') : params.to,
      Subject: params.subject,
      HtmlBody: params.html,
      TextBody: params.text,
      Cc: params.cc ? (Array.isArray(params.cc) ? params.cc.join(', ') : params.cc) : undefined,
      Bcc: params.bcc ? (Array.isArray(params.bcc) ? params.bcc.join(', ') : params.bcc) : undefined,
      ReplyTo: params.replyTo,
      Attachments: params.attachments?.map(att => ({
        Name: att.filename,
        Content: att.content.toString('base64'),
        ContentType: att.contentType,
      })),
    });

    return {
      messageId: response.MessageID,
      accepted: [response.To],
      response: 'Email sent via Postmark',
    };
  }

  async sendTemplate<T = any>(params: SendTemplateParams<T>): Promise<SendEmailResult> {
    const response = await this.client.sendEmailWithTemplate({
      From: params.from,
      To: Array.isArray(params.to) ? params.to.join(', ') : params.to,
      TemplateId: parseInt(params.templateId), // Postmark uses numeric IDs
      TemplateModel: params.templateData,
    });

    return {
      messageId: response.MessageID,
      accepted: [response.To],
      response: 'Template email sent via Postmark',
    };
  }

  async verify(): Promise<boolean> {
    try {
      await this.client.getServer();
      return true;
    } catch {
      return false;
    }
  }
}
```

### AWS SES Provider

```typescript
import { Injectable } from '@nestjs/common';
import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses';
import { EmailProvider, SendEmailParams, SendEmailResult } from '../interfaces';

@Injectable()
export class AwsSesEmailProvider implements EmailProvider {
  readonly name = 'aws-ses';
  private client: SESClient;

  constructor(region: string) {
    this.client = new SESClient({ region });
  }

  async send(params: SendEmailParams): Promise<SendEmailResult> {
    const command = new SendEmailCommand({
      Source: params.from,
      Destination: {
        ToAddresses: Array.isArray(params.to) ? params.to : [params.to],
        CcAddresses: params.cc ? (Array.isArray(params.cc) ? params.cc : [params.cc]) : undefined,
        BccAddresses: params.bcc ? (Array.isArray(params.bcc) ? params.bcc : [params.bcc]) : undefined,
      },
      Message: {
        Subject: { Data: params.subject },
        Body: {
          Html: { Data: params.html },
          Text: params.text ? { Data: params.text } : undefined,
        },
      },
      ReplyToAddresses: params.replyTo ? [params.replyTo] : undefined,
    });

    const response = await this.client.send(command);

    return {
      messageId: response.MessageId,
      accepted: Array.isArray(params.to) ? params.to : [params.to],
      response: 'Email sent via AWS SES',
    };
  }

  async sendTemplate<T = any>(params: SendTemplateParams<T>): Promise<SendEmailResult> {
    // AWS SES uses SendTemplatedEmail command
    // Implementation similar to send() but with TemplateData
    throw new Error('Template sending not implemented for AWS SES');
  }

  async verify(): Promise<boolean> {
    return true; // AWS SES doesn't have a verify endpoint
  }
}
```

## Common Use Cases

### 1. Invitation Emails (Organizations)

```typescript
@Injectable()
export class InvitationsService {
  constructor(private emailService: EmailService) {}

  async sendInvitation(invitation: Invitation, inviter: User, org: Organization) {
    await this.emailService.sendTemplate({
      to: invitation.email,
      subject: `${inviter.name} invited you to ${org.name}`,
      templateId: 'invitation',
      templateData: {
        inviterName: inviter.name,
        organizationName: org.name,
        role: invitation.role,
        inviteLink: `${process.env.FRONTEND_URL}/accept-invite/${invitation.token}`,
        expiresAt: invitation.expiresAt.toLocaleDateString(),
        appName: 'My SaaS',
      },
    });
  }
}
```

### 2. Password Reset Emails

```typescript
@Injectable()
export class AuthService {
  constructor(private emailService: EmailService) {}

  async sendPasswordReset(user: User, resetToken: string) {
    await this.emailService.sendTemplate({
      to: user.email,
      subject: 'Password Reset Request',
      templateId: 'password-reset',
      templateData: {
        userName: user.name,
        resetLink: `${process.env.FRONTEND_URL}/reset-password/${resetToken}`,
        expiresInMinutes: 30,
        appName: 'My SaaS',
      },
    });
  }
}
```

### 3. Welcome Emails (New Users)

```typescript
@Injectable()
export class OnboardingService {
  constructor(private emailService: EmailService) {}

  async sendWelcomeEmail(user: User, subscription: Subscription) {
    await this.emailService.sendTemplate({
      to: user.email,
      subject: 'Welcome to My SaaS!',
      templateId: 'welcome',
      templateData: {
        userName: user.name,
        trialDays: subscription.trialDays,
        nextSteps: [
          'Complete your profile',
          'Create your first organization',
          'Invite team members',
          'Explore features',
        ],
        dashboardLink: `${process.env.FRONTEND_URL}/dashboard`,
        helpCenterLink: `${process.env.FRONTEND_URL}/help`,
        appName: 'My SaaS',
      },
    });
  }
}
```

### 4. Bulk Emails

```typescript
async sendBulkNotifications(users: User[], message: string) {
  const promises = users.map(user =>
    this.emailService.send({
      to: user.email,
      subject: 'Important Notification',
      html: `<p>Hi ${user.name},</p><p>${message}</p>`,
    })
  );

  await Promise.all(promises);
}
```

## Environment Variables

Add to your `.env` file:

```bash
# Email Configuration
EMAIL_FROM=noreply@example.com
EMAIL_PROVIDER=console  # or 'sendgrid', 'postmark', 'ses'

# Sendgrid (if using)
SENDGRID_API_KEY=SG.xxx

# Postmark (if using)
POSTMARK_SERVER_TOKEN=xxx

# AWS SES (if using)
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=xxx
AWS_SECRET_ACCESS_KEY=xxx
```

## Testing

### Unit Tests

```typescript
describe('EmailService', () => {
  let service: EmailService;
  let provider: EmailProvider;

  beforeEach(async () => {
    provider = {
      name: 'test',
      send: jest.fn().mockResolvedValue({
        messageId: 'test-123',
        accepted: ['test@example.com'],
      }),
      sendTemplate: jest.fn(),
    } as any;

    const module = await Test.createTestingModule({
      providers: [
        EmailService,
        { provide: EMAIL_PROVIDER, useValue: provider },
        { provide: EMAIL_CONFIG, useValue: { defaultFrom: 'noreply@test.com' } },
      ],
    }).compile();

    service = module.get<EmailService>(EmailService);
  });

  it('should send email', async () => {
    const result = await service.send({
      to: 'test@example.com',
      subject: 'Test',
      html: '<p>Test</p>',
    });

    expect(provider.send).toHaveBeenCalled();
    expect(result.messageId).toBe('test-123');
  });
});
```

### E2E Tests with Console Provider

```typescript
describe('Invitations (e2e)', () => {
  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [
        AppModule,
        EmailModule.forRoot({
          provider: new ConsoleEmailProvider(),
          config: { defaultFrom: 'test@example.com' },
        }),
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('should send invitation email', async () => {
    // EmailService will log to console instead of sending real email
    const res = await request(app.getHttpServer())
      .post('/api/v1/organizations/org-123/invitations')
      .set('Authorization', `Bearer ${token}`)
      .send({ email: 'newuser@example.com', role: 'member' })
      .expect(201);

    expect(res.body.invitation).toBeDefined();
    // Check console logs for email output
  });
});
```

## Best Practices

1. **Use Console Provider in Development**
   - Set up console provider for local dev
   - No need to configure real email service locally
   - Emails are logged to terminal for debugging

2. **Template Organization**
   - Keep templates in `src/email/templates/`
   - Use clear naming (invitation.hbs, password-reset.hbs)
   - Include both HTML and text versions when possible

3. **Error Handling**
   - Wrap email sends in try-catch
   - Don't fail user operations if email fails
   - Log email errors for monitoring

4. **Queue Long-Running Jobs**
   - For bulk emails, use a queue (BullMQ)
   - Don't block HTTP requests waiting for emails
   - Projects can implement queue integration

5. **Testing**
   - Use ConsoleEmailProvider in tests
   - Mock EmailService for unit tests
   - Verify email content in E2E tests

6. **Security**
   - Never expose API keys in code
   - Use environment variables
   - Validate email addresses before sending
   - Implement rate limiting on email endpoints

## Migration from Boilerplate to Project

```bash
# 1. Clone boilerplate
git clone saas-boilerplate my-project

# 2. Install email provider SDK
cd my-project/backend
npm install @sendgrid/mail

# 3. Create provider implementation
# Create: src/email/providers/sendgrid-email.provider.ts

# 4. Configure in app.module.ts
# Update EmailModule.forRoot() with your provider

# 5. Add environment variables
echo "SENDGRID_API_KEY=your-key" >> .env
echo "EMAIL_FROM=noreply@myapp.com" >> .env

# 6. Test
npm run start:dev
# Send test email via API or service
```

## Summary

The email system provides:
- ✅ **Provider abstraction**: Swap Sendgrid for Postmark without changing business logic
- ✅ **Template rendering**: Handlebars templates with type-safe data
- ✅ **Development mode**: Console provider for local development
- ✅ **Type safety**: TypeScript interfaces for all email operations
- ✅ **Production ready**: Built on proven patterns

The boilerplate includes the **abstraction and rendering engine**, you add the **provider implementation** specific to your chosen email service.
