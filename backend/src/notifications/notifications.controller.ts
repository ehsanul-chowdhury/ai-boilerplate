import {
  Controller,
  Get,
  Post,
  Param,
  ParseUUIDPipe,
  Body,
  UseGuards,
  Query,
  Patch,
  Delete,
} from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { SupabaseAuthGuard } from '../common/guards/supabase-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UpdatePreferenceDto } from './dto/update-preference.dto';

/**
 * Notifications Controller
 *
 * Endpoints for managing user notifications and preferences.
 */
@Controller('notifications')
@UseGuards(SupabaseAuthGuard)
export class NotificationsController {
  constructor(private notificationsService: NotificationsService) {}

  /**
   * Get all notifications for the current user
   */
  @Get()
  async getNotifications(
    @CurrentUser('id') userId: string,
    @Query('limit') limit?: string,
  ) {
    const notifications = await this.notificationsService.getNotifications(
      userId,
      limit ? parseInt(limit) : 50,
    );

    return { notifications };
  }

  /**
   * Get unread notifications for the current user
   */
  @Get('unread')
  async getUnreadNotifications(@CurrentUser('id') userId: string) {
    const notifications =
      await this.notificationsService.getUnreadNotifications(userId);
    const count = notifications.length;

    return { notifications, count };
  }

  /**
   * Get unread notification count
   */
  @Get('unread/count')
  async getUnreadCount(@CurrentUser('id') userId: string) {
    const count = await this.notificationsService.getUnreadCount(userId);
    return { count };
  }

  /**
   * Mark a notification as read
   */
  @Patch(':id/read')
  async markAsRead(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
  ) {
    const notification = await this.notificationsService.markAsRead(id, userId);
    return { notification };
  }

  /**
   * Mark all notifications as read
   */
  @Post('mark-all-read')
  async markAllAsRead(@CurrentUser('id') userId: string) {
    await this.notificationsService.markAllAsRead(userId);
    return { success: true };
  }

  /**
   * Delete a notification
   */
  @Delete(':id')
  async deleteNotification(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
  ) {
    await this.notificationsService.deleteNotification(id, userId);
    return { success: true };
  }

  /**
   * Get notification preferences for the current user
   */
  @Get('preferences')
  async getPreferences(@CurrentUser('id') userId: string) {
    const preferences = await this.notificationsService.getPreferences(userId);
    return { preferences };
  }

  /**
   * Update notification preference
   */
  @Patch('preferences')
  async updatePreference(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdatePreferenceDto,
  ) {
    const preference = await this.notificationsService.updatePreference(
      userId,
      dto.notificationType,
      dto.channel,
      dto.enabled,
    );

    return { preference };
  }

  /**
   * Get list of registered notification channels
   */
  @Get('channels')
  async getChannels() {
    const channels = this.notificationsService.getRegisteredChannels();
    return { channels };
  }
}
