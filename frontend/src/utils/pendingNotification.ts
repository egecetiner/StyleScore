/**
 * Global store for pending notification navigation.
 * When a push notification is tapped (especially on cold start),
 * we store the navigation data here so that after the app finishes
 * its initial routing (in index.tsx), it can check and navigate
 * to the correct screen.
 */

interface PendingNotificationData {
    type: string;
    senderId?: string;
    senderUsername?: string;
    conversationId?: string;
}

let pendingNotification: PendingNotificationData | null = null;

export function setPendingNotification(data: PendingNotificationData): void {
    pendingNotification = data;
}

export function consumePendingNotification(): PendingNotificationData | null {
    const data = pendingNotification;
    pendingNotification = null;
    return data;
}
