/**
 * Notification i18n utility
 * Provides localized notification text for supported languages (en, tr)
 */

type TranslationKey =
    // Chat keys
    | 'chatSingle'
    | 'chatMultiple'
    | 'newMessages'
    | 'twoSenders'
    | 'manySenders'
    | 'someone'
    // Notification engine keys
    | 'firstFollowerTitle'
    | 'firstFollowerBody'
    | 'firstCommentTitle'
    | 'firstCommentBody'
    | 'firstVoteTitle'
    | 'firstVoteBody'
    | 'competitionReadyTitle'
    | 'competitionReadyBody'
    | 'badgeEarnedTitle'
    | 'badgeEarnedBody'
    | 'vipCommentTitle'
    | 'vipCommentBody'
    | 'newFollowerBody'
    | 'batchFollowers'
    | 'followerMilestone'
    | 'newCommentBody'
    | 'batchComments'
    | 'commentMilestone'
    | 'voteMilestone'
    | 'commentLikeMilestone'
    | 'mixedBatchTitle'
    | 'mixedBatchBody'
    | 'eveningDigestTitle'
    | 'eveningDigestBody'
    | 'batchToastSummary';

const translations: Record<string, Record<TranslationKey, string>> = {
    en: {
        // Chat
        chatSingle: 'sent you a message',
        chatMultiple: 'sent you {{count}} messages',
        newMessages: 'New Messages',
        twoSenders: '{{a}} and {{b}} sent messages',
        manySenders: '{{count}} new messages ✉️',
        someone: 'Someone',

        // Tier 1: Firsts
        firstFollowerTitle: '🎉 Your First Follower!',
        firstFollowerBody: '{{actor}} is now following you!',
        firstCommentTitle: '💬 First Comment!',
        firstCommentBody: '{{actor}} left the first comment on your poll!',
        firstVoteTitle: '🗳️ First Vote!',
        firstVoteBody: '{{actor}} cast the first vote on your poll!',
        competitionReadyTitle: '🏆 Competition Started!',
        competitionReadyBody: 'Your room is full — the competition is starting!',
        badgeEarnedTitle: '🏅 Badge Earned!',
        badgeEarnedBody: 'You earned a new badge!',
        vipCommentTitle: '⭐ VIP Comment',
        vipCommentBody: '{{actor}} commented on your poll',

        // Tier 2: Batch
        newFollowerBody: '{{actor}} started following you',
        batchFollowers: '{{actor}} and {{count}} others followed you',
        followerMilestone: '🎯 You reached {{count}} followers!',
        newCommentBody: '{{actor}} commented on your poll',
        batchComments: '{{actor}} and {{count}} others commented on your poll',
        commentMilestone: '💬 Your poll reached {{count}} comments!',
        voteMilestone: '🗳️ Your poll reached {{count}} votes!',
        commentLikeMilestone: '❤️ Your comment reached {{count}} likes!',

        // Mixed batch
        mixedBatchTitle: '🔥 Something cool is happening!',
        mixedBatchBody: 'Notifications are piling up, come check it out!',

        // Evening digest
        eveningDigestTitle: '📬 Daily Summary',
        eveningDigestBody: 'You missed {{count}}+ notifications today. See what happened!',

        // In-app toast summary
        batchToastSummary: '{{count}} new notifications',
    },
    tr: {
        // Chat
        chatSingle: 'size mesaj gönderdi',
        chatMultiple: 'size {{count}} mesaj gönderdi',
        newMessages: 'Yeni Mesajlar',
        twoSenders: '{{a}} ve {{b}} mesaj gönderdi',
        manySenders: '{{count}} kişiden yeni mesaj ✉️',
        someone: 'Birisi',

        // Tier 1: Firsts
        firstFollowerTitle: '🎉 İlk Takipçin!',
        firstFollowerBody: '{{actor}} seni takip etmeye başladı!',
        firstCommentTitle: '💬 İlk Yorum!',
        firstCommentBody: '{{actor}} anketine ilk yorumu yaptı!',
        firstVoteTitle: '🗳️ İlk Oy!',
        firstVoteBody: '{{actor}} anketine ilk oyu verdi!',
        competitionReadyTitle: '🏆 Yarışma Başlıyor!',
        competitionReadyBody: 'Odanız doldu, yarışma başlıyor!',
        badgeEarnedTitle: '🏅 Rozet Kazandın!',
        badgeEarnedBody: 'Yeni bir rozet kazandın!',
        vipCommentTitle: '⭐ VIP Yorum',
        vipCommentBody: '{{actor}} anketine yorum yaptı',

        // Tier 2: Batch
        newFollowerBody: '{{actor}} seni takip etmeye başladı',
        batchFollowers: '{{actor}} ve {{count}} diğer kişi seni takip etti',
        followerMilestone: '🎯 {{count}} takipçiye ulaştın!',
        newCommentBody: '{{actor}} anketine yorum yaptı',
        batchComments: '{{actor}} ve {{count}} diğer kişi anketine yorum yaptı',
        commentMilestone: '💬 Anketin {{count}} yoruma ulaştı!',
        voteMilestone: '🗳️ Anketin {{count}} oya ulaştı!',
        commentLikeMilestone: '❤️ Yorumun {{count}} beğeniye ulaştı!',

        // Mixed batch
        mixedBatchTitle: '🔥 Havalı bir şeyler oluyor!',
        mixedBatchBody: 'Bildirimler çok ağırlaştı, neler olduğunu gör!',

        // Evening digest
        eveningDigestTitle: '📬 Günlük Özet',
        eveningDigestBody: 'Bugün {{count}}+ bildirimi kaçırdın. Neler olduğunu gör!',

        // In-app toast summary
        batchToastSummary: '{{count}} yeni bildirim',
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
