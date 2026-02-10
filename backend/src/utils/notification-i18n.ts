/**
 * Notification i18n utility
 * Provides localized notification text for supported languages (en, tr)
 */

type TranslationKey =
    | 'chatSingle'
    | 'chatMultiple'
    | 'newMessages'
    | 'twoSenders'
    | 'manySenders'
    | 'someone';

const translations: Record<string, Record<TranslationKey, string>> = {
    en: {
        chatSingle: 'sent you a message',
        chatMultiple: 'sent you {{count}} messages',
        newMessages: 'New Messages',
        twoSenders: '{{a}} and {{b}} sent messages',
        manySenders: '{{count}} new messages ✉️',
        someone: 'Someone',
    },
    tr: {
        chatSingle: 'size mesaj gönderdi',
        chatMultiple: 'size {{count}} mesaj gönderdi',
        newMessages: 'Yeni Mesajlar',
        twoSenders: '{{a}} ve {{b}} mesaj gönderdi',
        manySenders: '{{count}} kişiden yeni mesaj ✉️',
        someone: 'Birisi',
    },
};

/**
 * Get a localized notification string
 * Falls back to English if the language is not supported
 */
export function getNotificationText(
    lang: string,
    key: TranslationKey,
    params?: Record<string, string | number>
): string {
    const langKey = lang.startsWith('tr') ? 'tr' : 'en';
    let text = translations[langKey]?.[key] ?? translations['en'][key];

    if (params) {
        for (const [k, v] of Object.entries(params)) {
            text = text.replace(`{{${k}}}`, String(v));
        }
    }

    return text;
}
