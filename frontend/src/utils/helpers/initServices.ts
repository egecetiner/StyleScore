import * as Sentry from '@sentry/react-native';

export const initExternalServices = () => {
    // Sentry Initialization
    Sentry.init({
        dsn: 'https://2b0c1cf1815a421cf7434e9351fa301f@o4510748639690752.ingest.de.sentry.io/4510748646178896',
        environment: __DEV__ ? 'development' : 'production',
        tracesSampleRate: __DEV__ ? 0 : 0.1,
        enableAutoSessionTracking: !__DEV__,
        beforeSend(event, hint) {
            const error = hint.originalException;
            if (error && typeof error === 'object') {
                // Hata kodlarına göre filtreleme
                if ('code' in error) {
                    const code = (error as any).code;
                    const ignoredCodes = [
                        'auth/wrong-password',
                        'auth/user-not-found',
                        'auth/invalid-email',
                        'auth/too-many-requests',
                        'auth/email-already-in-use',
                        'auth/weak-password',
                    ];
                    if (ignoredCodes.includes(code)) return null;
                }

                // Hata mesajı içeriğine göre filtreleme
                if ('message' in error) {
                    const message = (error as any).message || '';
                    const ignoredMessages = ['Poll not found', 'Anket bulunamadı', 'blocked'];
                    if (ignoredMessages.some(msg => message.includes(msg))) return null;
                }
            }
            return event;
        },
    });
};

// PostHog Config (RootLayout'taki Provider için sabitleri buradan çekebilirsin)
export const POSTHOG_CONFIG = {
    apiKey: "phc_dEhk2qDUw37Fh4W791XwE8tBImHWRH9Bior0ZqzfjCQ",
    options: {
        host: "https://eu.i.posthog.com",
        enableSessionReplay: false,
        flushAt: 20, // Her 20 event'te flush et (varsayılan: 100)
        flushInterval: 10000, // 10 saniyede bir flush (varsayılan: 30000)
        maxBatchSize: 20, // Maximum batch size
        maxQueueSize: 100, // Queue'da max 100 event tut
    }
};