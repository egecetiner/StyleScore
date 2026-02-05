import { PostHog } from 'posthog-node';
import { config, isProd } from '../config/index.js';

let posthog: PostHog | null = null;

export function initAnalytics(): void {
    if (!config.POSTHOG_API_KEY) {
        console.warn('⚠️ PostHog API key not configured, analytics disabled');
        return;
    }

    posthog = new PostHog(config.POSTHOG_API_KEY, {
        host: config.POSTHOG_HOST,
        flushAt: isProd ? 20 : 1, // Flush immediately in dev
        flushInterval: isProd ? 10000 : 0,
    });

    console.info('✅ PostHog analytics initialized');
}

export async function shutdownAnalytics(): Promise<void> {
    if (posthog) {
        await posthog.shutdown();
    }
}

// Analytics event types
export type AnalyticsEvent =
    | 'user_signup'
    | 'user_login'
    | 'user_deleted'
    | 'poll_created'
    | 'poll_voted'
    | 'comment_added'
    | 'user_followed'
    | 'message_sent'
    | 'badge_earned'
    | 'competition_created'
    | 'competition_joined'
    | 'competition_activated'
    | 'competition_left'
    | 'competition_withdrawn';

export interface AnalyticsProperties {
    [key: string]: string | number | boolean | null | undefined;
}

/**
 * Track an analytics event
 */
export function trackEvent(
    userId: string,
    event: AnalyticsEvent,
    properties?: AnalyticsProperties
): void {
    if (!posthog) return;

    posthog.capture({
        distinctId: userId,
        event,
        properties: {
            ...properties,
            timestamp: new Date().toISOString(),
        },
    });
}

/**
 * Identify a user with their properties
 */
export function identifyUser(
    userId: string,
    properties: AnalyticsProperties
): void {
    if (!posthog) return;

    posthog.identify({
        distinctId: userId,
        properties,
    });
}
