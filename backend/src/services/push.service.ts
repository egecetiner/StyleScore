import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';

const ONESIGNAL_API_URL = 'https://api.onesignal.com/notifications';

interface PushNotificationOptions {
  /** Target user's Firebase UID (mapped via OneSignal external_id) */
  userId: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  /** Collapse ID to replace previous notification with same ID on device */
  collapseId?: string;
  ios_badgeType?: 'None' | 'SetTo' | 'Increase';
  ios_badgeCount?: number;
}

/**
 * Send a push notification to a specific user via OneSignal REST API.
 * Uses external_id targeting (Firebase UID) — no need to store subscription IDs.
 */
export async function sendPushNotification(options: PushNotificationOptions): Promise<void> {
  const { userId, title, body, data, collapseId, ios_badgeType, ios_badgeCount } = options;

  try {
    const payload: Record<string, unknown> = {
      app_id: config.ONESIGNAL_APP_ID,
      include_aliases: { external_id: [userId] },
      target_channel: 'push',
      headings: { en: title },
      contents: { en: body },
      data: data || {},
      ios_badgeType: ios_badgeType || 'Increase',
      ios_badgeCount: ios_badgeCount !== undefined ? ios_badgeCount : 1,
    };

    // Grouping/collapsing: replaces previous notification with same ID
    if (collapseId) {
      payload.collapse_id = collapseId;
      payload.android_group = collapseId;
      payload.thread_id = collapseId; // iOS grouping
    }

    const response = await fetch(ONESIGNAL_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Key ${config.ONESIGNAL_API_KEY}`,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      logger.error({ userId, status: response.status, errorBody }, 'OneSignal API error');
      return;
    }

    const result = (await response.json()) as { id?: string };
    logger.info({ userId, notificationId: result.id }, 'Push notification sent');
  } catch (error) {
    logger.error({ err: error, userId }, 'Failed to send push notification');
  }
}
