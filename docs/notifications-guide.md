### Notifications System Guide

## Overview

The notifications system provides a **multi-channel** notification framework for SaaS applications. It supports in-app notifications, email notifications, and can be extended with custom channels (SMS, push, Slack, etc).

**Key Features:**
- ✅ Multi-channel delivery (in-app, email, SMS, push, etc)
- ✅ User preferences (opt-in/opt-out per type and channel)
- ✅ Notification history and tracking
- ✅ Mark as read/unread
- ✅ Channel abstraction (easy to add new channels)
- ✅ Organization-scoped notifications

## Architecture

```
┌──────────────────┐
│  Your Service    │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│NotificationService│ ← Stores in DB, manages preferences
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Channels         │
├──────────────────┤
│ InAppChannel     │ ← Stores in database
│ EmailChannel     │ ← Sends via EmailService
│ SmsChannel       │ ← Custom (Twilio, etc)
│ PushChannel      │ ← Custom (FCM, etc)
└──────────────────┘
```

## Database Schema

### `notifications` Table

Stores all notifications for users:

| Column            | Type      | Description                                  |
|-------------------|-----------|----------------------------------------------|
| id                | UUID      | Primary key                                  |
| user_id           | UUID      | User receiving the notification              |
| organization_id   | UUID      | Organization context (NULL for global)       |
| type              | TEXT      | Notification type ('invitation', 'member_added', etc) |
| title             | TEXT      | Notification title                           |
| message           | TEXT      | Notification message                         |
| metadata          | JSONB     | Additional context (links, IDs, etc)         |
| channel           | TEXT      | Channel used ('in-app', 'email', 'sms')      |
| read_at           | TIMESTAMP | When notification was read (NULL = unread)   |
| created_at        | TIMESTAMP | When notification was created                |

### `notification_preferences` Table

User preferences for notification types and channels:

| Column              | Type      | Description                                |
|---------------------|-----------|---------------------------------------------|
| id                  | UUID      | Primary key                                |
| user_id             | UUID      | User                                       |
| notification_type   | TEXT      | Type of notification                       |
| channel             | TEXT      | Channel ('email', 'sms', 'push')           |
| enabled             | BOOLEAN   | Whether this type+channel is enabled       |

## Quick Start

### 1. Send a Notification

```typescript
import { Injectable } from '@nestjs/common';
import { NotificationsService } from './notifications/notifications.service';

@Injectable()
export class MembershipsService {
  constructor(private notificationsService: NotificationsService) {}

  async addMember(org: Organization, user: User, addedBy: User) {
    // ... add member logic ...

    // Send notification
    await this.notificationsService.send({
      userId: user.id,
      organizationId: org.id,
      type: 'member_added',
      title: 'Added to organization',
      message: `${addedBy.name} added you to ${org.name}`,
      channels: ['in-app', 'email'],
      metadata: {
        userEmail: user.email,
        link: `https://app.example.com/organizations/${org.id}`,
      },
    });
  }
}
```

### 2. Get User Notifications (Frontend)

```typescript
// GET /api/v1/notifications
const { notifications } = await api.get('/notifications');

// GET /api/v1/notifications/unread
const { notifications, count } = await api.get('/notifications/unread');

// GET /api/v1/notifications/unread/count
const { count } = await api.get('/notifications/unread/count');
```

### 3. Mark Notification as Read

```typescript
// PATCH /api/v1/notifications/:id/read
await api.patch(`/notifications/${notificationId}/read`);

// POST /api/v1/notifications/mark-all-read
await api.post('/notifications/mark-all-read');
```

### 4. Delete Notification

```typescript
// DELETE /api/v1/notifications/:id
await api.delete(`/notifications/${notificationId}`);
```

## Built-in Channels

### In-App Channel

Always included. Stores notifications in the database for display in the app UI.

```typescript
// Automatically registered
// No configuration needed
```

Notifications are stored in the `notifications` table and can be retrieved via the API.

### Email Channel

Sends notifications via email using the EmailService.

**Requirements:**
- EmailService must be configured with an email provider
- User email must be provided in metadata

```typescript
await this.notificationsService.send({
  userId: user.id,
  type: 'invitation',
  title: 'You have been invited',
  message: 'John invited you to join ABC Organization',
  channels: ['in-app', 'email'],
  metadata: {
    userEmail: user.email, // Required for email channel
    link: 'https://app.example.com/accept-invite/token',
  },
});
```

The email channel uses a simple HTML template by default. Projects can override this:

```typescript
// src/notifications/channels/email.channel.ts
// Override buildEmailHtml() method to use custom templates
```

## User Preferences

Users can opt-in or opt-out of notification types per channel.

### Get Preferences

```typescript
// GET /api/v1/notifications/preferences
const { preferences } = await api.get('/notifications/preferences');

// Returns:
[
  { notificationType: 'invitation', channel: 'email', enabled: true },
  { notificationType: 'invitation', channel: 'sms', enabled: false },
  { notificationType: 'member_added', channel: 'email', enabled: true },
]
```

### Update Preference

```typescript
// PATCH /api/v1/notifications/preferences
await api.patch('/notifications/preferences', {
  notificationType: 'invitation',
  channel: 'email',
  enabled: false, // Disable email notifications for invitations
});
```

### How Preferences Work

When sending a notification, the service checks user preferences:

1. If no preference exists → **allow by default** (opt-in)
2. If preference exists → check `enabled` field
3. Only send through channels where `enabled = true`

```typescript
// User has disabled email for 'invitation' type
await this.notificationsService.send({
  userId: user.id,
  type: 'invitation',
  channels: ['in-app', 'email'],
  // ...
});

// Result:
// ✅ In-app notification sent
// ❌ Email NOT sent (user preference disabled)
```

## Custom Notification Channels

### Implementing a Custom Channel

**Example: SMS Channel (Twilio)**

```typescript
// src/notifications/channels/sms.channel.ts
import { Injectable, Logger } from '@nestjs/common';
import { NotificationChannel, SendNotificationParams, SendNotificationResult } from '../interfaces';
import { Twilio } from 'twilio';

@Injectable()
export class SmsChannel implements NotificationChannel {
  readonly name = 'sms';
  private readonly logger = new Logger(SmsChannel.name);
  private client: Twilio;

  constructor(accountSid: string, authToken: string, fromNumber: string) {
    this.client = new Twilio(accountSid, authToken);
    this.fromNumber = fromNumber;
  }

  async send(params: SendNotificationParams): Promise<SendNotificationResult> {
    // Get user phone from metadata
    const phoneNumber = params.metadata?.userPhone;

    if (!phoneNumber) {
      return {
        success: false,
        error: 'No phone number provided',
      };
    }

    try {
      const message = await this.client.messages.create({
        body: `${params.title}: ${params.message}`,
        from: this.fromNumber,
        to: phoneNumber,
      });

      this.logger.log(`SMS sent to ${phoneNumber}: ${message.sid}`);

      return {
        success: true,
        messageId: message.sid,
      };
    } catch (error) {
      this.logger.error(`Failed to send SMS: ${error.message}`, error.stack);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  async isAvailable(): Promise<boolean> {
    return true;
  }
}
```

### Registering Custom Channels

**In AppModule:**

```typescript
import { NotificationsModule } from './notifications/notifications.module';
import { SmsChannel } from './notifications/channels/sms.channel';

@Module({
  imports: [
    NotificationsModule.forRoot({
      additionalChannels: [
        new SmsChannel(
          process.env.TWILIO_ACCOUNT_SID,
          process.env.TWILIO_AUTH_TOKEN,
          process.env.TWILIO_FROM_NUMBER,
        ),
      ],
      isGlobal: true,
    }),
  ],
})
export class AppModule {}
```

**Async Configuration:**

```typescript
NotificationsModule.forRootAsync({
  imports: [ConfigModule],
  inject: [ConfigService],
  useFactory: async (configService: ConfigService) => ({
    additionalChannels: [
      new SmsChannel(
        configService.get('TWILIO_ACCOUNT_SID'),
        configService.get('TWILIO_AUTH_TOKEN'),
        configService.get('TWILIO_FROM_NUMBER'),
      ),
    ],
  }),
  isGlobal: true,
})
```

## Common Notification Types

### 1. Invitation Notifications

```typescript
await this.notificationsService.send({
  userId: invitedUser.id,
  organizationId: org.id,
  type: 'invitation',
  title: `Invitation to ${org.name}`,
  message: `${inviter.name} invited you to join ${org.name} as ${role}`,
  channels: ['in-app', 'email'],
  metadata: {
    userEmail: invitedUser.email,
    inviterId: inviter.id,
    role: role,
    link: `${process.env.FRONTEND_URL}/accept-invite/${token}`,
  },
});
```

### 2. Member Added Notifications

```typescript
await this.notificationsService.send({
  userId: newMember.id,
  organizationId: org.id,
  type: 'member_added',
  title: 'Added to organization',
  message: `You have been added to ${org.name}`,
  channels: ['in-app', 'email'],
  metadata: {
    userEmail: newMember.email,
    addedBy: admin.name,
    link: `${process.env.FRONTEND_URL}/organizations/${org.id}`,
  },
});
```

### 3. Subscription Expiring Notifications

```typescript
await this.notificationsService.send({
  userId: owner.id,
  organizationId: org.id,
  type: 'subscription_expiring',
  title: 'Trial ending soon',
  message: `Your trial ends in ${daysLeft} days. Upgrade to continue.`,
  channels: ['in-app', 'email'],
  metadata: {
    userEmail: owner.email,
    daysLeft,
    link: `${process.env.FRONTEND_URL}/billing/upgrade`,
  },
});
```

### 4. System Announcements (Global)

```typescript
// Notify all users (loop through users)
for (const user of users) {
  await this.notificationsService.send({
    userId: user.id,
    organizationId: null, // Global notification
    type: 'system_announcement',
    title: 'New feature available',
    message: 'We just launched a new feature!',
    channels: ['in-app'],
    metadata: {
      link: `${process.env.FRONTEND_URL}/whats-new`,
    },
  });
}
```

## Frontend Integration

### Notification Bell Component

```typescript
'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Bell } from 'lucide-react';

export function NotificationBell() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    loadUnreadCount();

    // Poll every 30 seconds
    const interval = setInterval(loadUnreadCount, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadUnreadCount = async () => {
    const { count } = await api.get('/notifications/unread/count');
    setCount(count);
  };

  return (
    <button onClick={() => window.location.href = '/notifications'}>
      <Bell className="h-5 w-5" />
      {count > 0 && (
        <Badge variant="destructive">{count > 99 ? '99+' : count}</Badge>
      )}
    </button>
  );
}
```

### Notification List Component

```typescript
'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export function NotificationList() {
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    const { notifications } = await api.get('/notifications?limit=20');
    setNotifications(notifications);
  };

  const markAsRead = async (id: string) => {
    await api.patch(`/notifications/${id}/read`);
    loadNotifications();
  };

  return (
    <div className="space-y-2">
      {notifications.map((notification) => (
        <div
          key={notification.id}
          className={`p-4 border rounded ${notification.readAt ? 'bg-gray-50' : 'bg-white'}`}
          onClick={() => markAsRead(notification.id)}
        >
          <h3 className="font-semibold">{notification.title}</h3>
          <p className="text-sm text-gray-600">{notification.message}</p>
          <p className="text-xs text-gray-400 mt-2">
            {new Date(notification.createdAt).toLocaleString()}
          </p>
        </div>
      ))}
    </div>
  );
}
```

### Notification Preferences UI

```typescript
'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Switch } from '@/components/ui/switch';

export function NotificationPreferences() {
  const [preferences, setPreferences] = useState([]);

  useEffect(() => {
    loadPreferences();
  }, []);

  const loadPreferences = async () => {
    const { preferences } = await api.get('/notifications/preferences');
    setPreferences(preferences);
  };

  const togglePreference = async (type: string, channel: string, enabled: boolean) => {
    await api.patch('/notifications/preferences', {
      notificationType: type,
      channel,
      enabled: !enabled,
    });
    loadPreferences();
  };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">Notification Preferences</h2>
      {preferences.map((pref) => (
        <div key={`${pref.notificationType}-${pref.channel}`} className="flex items-center justify-between">
          <div>
            <p className="font-medium">{pref.notificationType}</p>
            <p className="text-sm text-gray-500">via {pref.channel}</p>
          </div>
          <Switch
            checked={pref.enabled}
            onCheckedChange={() => togglePreference(pref.notificationType, pref.channel, pref.enabled)}
          />
        </div>
      ))}
    </div>
  );
}
```

## Advanced Usage

### Bulk Notifications

```typescript
async sendBulkNotifications(userIds: string[], notification: Omit<SendNotificationParams, 'userId'>) {
  const promises = userIds.map(userId =>
    this.notificationsService.send({
      userId,
      ...notification,
    })
  );

  await Promise.allSettled(promises);
}
```

### Conditional Channels

```typescript
// Send email only for high-priority notifications
const channels = notification.priority === 'high'
  ? ['in-app', 'email', 'sms']
  : ['in-app'];

await this.notificationsService.send({
  userId: user.id,
  type: 'alert',
  title: 'Important Alert',
  message: 'Action required',
  channels,
  // ...
});
```

### Rich Metadata

```typescript
await this.notificationsService.send({
  userId: user.id,
  type: 'payment_failed',
  title: 'Payment Failed',
  message: 'Your payment could not be processed',
  channels: ['in-app', 'email'],
  metadata: {
    userEmail: user.email,
    invoiceId: invoice.id,
    amount: invoice.total,
    currency: 'USD',
    retryUrl: `${process.env.FRONTEND_URL}/billing/retry/${invoice.id}`,
    helpUrl: `${process.env.FRONTEND_URL}/help/payment-issues`,
  },
});
```

## Best Practices

1. **Always include userEmail in metadata** for email channel
   ```typescript
   metadata: {
     userEmail: user.email, // Required for email notifications
     // ... other metadata
   }
   ```

2. **Default to in-app + email** for important notifications
   ```typescript
   channels: ['in-app', 'email'] // Most users expect both
   ```

3. **Respect user preferences** - the system automatically checks preferences
   ```typescript
   // Service automatically filters channels based on user preferences
   // You just specify which channels you want to try
   ```

4. **Include action links** in metadata
   ```typescript
   metadata: {
     link: `${process.env.FRONTEND_URL}/action`,
   }
   ```

5. **Use consistent notification types** - define an enum
   ```typescript
   enum NotificationType {
     INVITATION = 'invitation',
     MEMBER_ADDED = 'member_added',
     SUBSCRIPTION_EXPIRING = 'subscription_expiring',
     PAYMENT_FAILED = 'payment_failed',
   }
   ```

6. **Don't block on notifications** - wrap in try-catch
   ```typescript
   try {
     await this.notificationsService.send({ ... });
   } catch (error) {
     // Log error but don't fail the operation
     this.logger.error('Failed to send notification', error);
   }
   ```

## Testing

### Unit Tests

```typescript
describe('NotificationsService', () => {
  let service: NotificationsService;
  let inAppChannel: InAppChannel;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        NotificationsService,
        { provide: DRIZZLE_TOKEN, useValue: mockDb },
        { provide: NOTIFICATION_CHANNELS, useValue: [new InAppChannel()] },
      ],
    }).compile();

    service = module.get<NotificationsService>(NotificationsService);
  });

  it('should send in-app notification', async () => {
    const notification = await service.send({
      userId: 'user-123',
      type: 'test',
      title: 'Test',
      message: 'Test message',
      channels: ['in-app'],
    });

    expect(notification.userId).toBe('user-123');
    expect(notification.title).toBe('Test');
  });
});
```

### E2E Tests

```typescript
describe('Notifications (e2e)', () => {
  it('should get unread notifications', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/notifications/unread')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(res.body.notifications).toBeDefined();
    expect(res.body.count).toBeGreaterThanOrEqual(0);
  });

  it('should mark notification as read', async () => {
    const res = await request(app.getHttpServer())
      .patch(`/api/v1/notifications/${notificationId}/read`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(res.body.notification.readAt).toBeDefined();
  });
});
```

## Summary

The notifications system provides:
- ✅ **Multi-channel delivery**: In-app, email, SMS, push, custom
- ✅ **User preferences**: Opt-in/opt-out per type and channel
- ✅ **Notification tracking**: Read/unread status, deletion
- ✅ **Channel abstraction**: Easy to add new channels
- ✅ **Production ready**: Built on proven patterns

The boilerplate includes **in-app and email channels**, you can add **custom channels** (SMS, push, Slack, etc) for your project.
