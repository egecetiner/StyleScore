/**
 * Backend error i18n utility
 * Provides localized error messages for supported languages (en, tr)
 */

import { prisma } from '../config/database.js';
import { redis, RedisKeys } from '../config/redis.js';

/**
 * Get the user's preferred language from the database (cached in Redis).
 * Falls back to 'en' if user is not found or has no preference.
 */
export async function getUserLanguage(userId: string): Promise<string> {
    const cacheKey = RedisKeys.userLanguage(userId);

    // Try cache first
    const cached = await redis.get(cacheKey);
    if (cached) return cached;

    try {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { language: true },
        });
        const lang = user?.language || 'en';

        // Cache indefinitely (language rarely changes, and we invalidate on update)
        await redis.set(cacheKey, lang);

        return lang;
    } catch {
        return 'en';
    }
}

type ErrorKey =
    | 'usernameAlreadyTaken'
    | 'emailAlreadyRegistered'
    | 'userNotFound'
    | 'usernameChangeLimit'
    | 'cannotFollowSelf'
    | 'cannotBlockSelf'
    | 'pollNotActive'
    | 'cannotVoteOwnPoll'
    | 'cannotVoteOwnCompetition'
    | 'alreadyVoted'
    | 'commentsDisabled'
    | 'notAuthorized'
    | 'pollNotFound'
    | 'commentNotFound'
    | 'competitionNotFound'
    | 'competitionFull'
    | 'alreadyInCompetition'
    | 'cannotWithdrawActive'
    | 'invalidVoteChoice'
    | 'notCompetitionPoll'
    | 'userNotInCompetition';

const translations: Record<string, Record<ErrorKey, string>> = {
    en: {
        usernameAlreadyTaken: 'Username already taken',
        emailAlreadyRegistered: 'Email already registered',
        userNotFound: 'User not found',
        usernameChangeLimit: 'Username can only be changed once per week. Try again in {{days}} days.',
        cannotFollowSelf: 'Cannot follow yourself',
        cannotBlockSelf: 'Cannot block yourself',
        pollNotActive: 'Poll is not active',
        cannotVoteOwnPoll: 'You cannot vote on your own poll',
        cannotVoteOwnCompetition: 'You cannot vote on a competition you are participating in',
        alreadyVoted: 'Already voted on this poll',
        commentsDisabled: 'Comments are turned off for this poll',
        notAuthorized: 'Not authorized to perform this action',
        pollNotFound: 'Poll not found',
        commentNotFound: 'Comment not found',
        competitionNotFound: 'Competition not found',
        competitionFull: 'Competition is already full',
        alreadyInCompetition: 'You already have a pending competition',
        cannotWithdrawActive: 'Cannot withdraw from active competition',
        invalidVoteChoice: 'Invalid vote choice',
        notCompetitionPoll: 'Not a competition poll',
        userNotInCompetition: 'User not in this competition',
    },
    tr: {
        usernameAlreadyTaken: 'Kullanıcı adı zaten alınmış',
        emailAlreadyRegistered: 'E-posta zaten kayıtlı',
        userNotFound: 'Kullanıcı bulunamadı',
        usernameChangeLimit: 'Kullanıcı adı haftada yalnızca bir kez değiştirilebilir. {{days}} gün sonra tekrar deneyin.',
        cannotFollowSelf: 'Kendinizi takip edemezsiniz',
        cannotBlockSelf: 'Kendinizi engelleyemezsiniz',
        pollNotActive: 'Anket aktif değil',
        cannotVoteOwnPoll: 'Kendi anketinize oy veremezsiniz',
        cannotVoteOwnCompetition: 'Katıldığınız yarışmaya oy veremezsiniz',
        alreadyVoted: 'Bu ankete zaten oy verdiniz',
        commentsDisabled: 'Bu anket için yorumlar kapatılmıştır',
        notAuthorized: 'Bu işlemi yapmaya yetkiniz yok',
        pollNotFound: 'Anket bulunamadı',
        commentNotFound: 'Yorum bulunamadı',
        competitionNotFound: 'Yarışma bulunamadı',
        competitionFull: 'Yarışma dolu',
        alreadyInCompetition: 'Zaten bekleyen bir yarışmanız var',
        cannotWithdrawActive: 'Aktif yarışmadan çekilemezsiniz',
        invalidVoteChoice: 'Geçersiz oy seçimi',
        notCompetitionPoll: 'Bu bir yarışma anketi değil',
        userNotInCompetition: 'Kullanıcı bu yarışmada değil',
    },
};

/**
 * Get a localized error message
 * Falls back to English if the language is not supported
 */
export function getErrorText(
    lang: string,
    key: ErrorKey,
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
