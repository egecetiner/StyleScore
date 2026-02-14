import { prisma } from '../config/database.js';
import { redis, RedisKeys } from '../config/redis.js';
import { CreateUserInput, UpdateUserInput, UserProfile } from '../types/index.js';
import { ConflictError, NotFoundError, BadRequestError } from '../middleware/errorHandler.js';
import { normalizeUsername } from '../utils/helpers.js';
import { trackEvent, identifyUser } from '../utils/analytics.js';
import { deleteResources, extractPublicIdFromUrl } from '../config/storage.js';
import { logger } from '../utils/logger.js';
import { getErrorText, getUserLanguage } from '../utils/error-i18n.js';
import { firebaseAuth } from '../config/firebase.js';
import type { Gender } from '@prisma/client';

/**
 * Generate a random avatar URL based on gender using DiceBear Avataaars
 * Uses different styling options for male, female, and other genders
 */
function getRandomAvatar(gender: Gender, seed?: string): string {
    const randomSeed = seed || Math.random().toString(36).substring(2, 15);

    // DiceBear Avataaars style options based on gender
    // Using v9 API: https://api.dicebear.com/9.x/avataaars/svg
    const baseUrl = 'https://api.dicebear.com/9.x/avataaars/png';

    let options: string[] = [`seed=${randomSeed}`];

    if (gender === 'MEN') {
        // Masculine options
        options.push(
            'top=shortCurly,shortFlat,shortRound,shortWaved,theCaesar,theCaesarAndSidePart,shaggy,shaggyMullet',
            'facialHair=beardLight,beardMedium,moustacheFancy,moustacheMagnum',
            'facialHairProbability=40',
            'clothing=blazerAndShirt,blazerAndSweater,collarAndSweater,hoodie,shirtCrewNeck'
        );
    } else if (gender === 'WOMEN') {
        // Feminine options
        options.push(
            'top=bob,bun,curly,curvy,straight01,straight02,straightAndStrand,longButNotTooLong,miaWallace,bigHair',
            'facialHairProbability=0',
            'clothing=blazerAndShirt,blazerAndSweater,collarAndSweater,shirtCrewNeck,shirtVNeck',
            'accessories=prescription01,prescription02,round',
            'accessoriesProbability=20'
        );
    } else {
        // Neutral options for OTHER/NONBINARY
        options.push(
            'top=hat,hijab,turban,winterHat1,winterHat02,winterHat03,bun,frizzle',
            'facialHairProbability=10',
            'clothing=hoodie,blazerAndSweater,collarAndSweater,shirtCrewNeck'
        );
    }

    // Common options for all
    options.push(
        'backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf',
        'backgroundType=gradientLinear'
    );

    return `${baseUrl}?${options.join('&')}`;
}

/**
 * Create a new user (sync with Firebase)
 * Uses upsert to handle cases where user already exists
 */
export async function createUser(
    input: CreateUserInput & { id: string; firebaseCreatedAt?: Date }
): Promise<UserProfile> {
    const normalizedUsername = normalizeUsername(input.username);

    // First, check if this user already exists by ID
    const existingUserById = await prisma.user.findUnique({
        where: { id: input.id },
        include: { badges: true },
    });

    if (existingUserById) {
        // User already synced, just return existing profile
        return mapToUserProfile(existingUserById);
    }

    // Check if username is taken by another user
    const existingUsername = await prisma.user.findFirst({
        where: {
            username: normalizedUsername,
            NOT: { id: input.id },
        },
    });

    if (existingUsername) {
        const lang = input.language || 'en';
        throw ConflictError(getErrorText(lang, 'usernameAlreadyTaken'));
    }

    // Check if email is taken by another user
    const existingEmail = await prisma.user.findFirst({
        where: {
            email: input.email,
            NOT: { id: input.id },
        },
    });

    if (existingEmail) {
        const lang = input.language || 'en';
        throw ConflictError(getErrorText(lang, 'emailAlreadyRegistered'));
    }

    // Check if this is a returning user (Firebase account created more than 1 minute ago)
    // This handles cases where backend DB was reset but Firebase users still exist
    const isReturningUser =
        input.firebaseCreatedAt && Date.now() - new Date(input.firebaseCreatedAt).getTime() > 60 * 1000;

    // Create new user
    // Create new user
    let user;
    try {
        user = await prisma.user.create({
            data: {
                id: input.id,
                email: input.email,
                username: normalizedUsername,
                gender: input.gender || 'OTHER',
                avatarUrl: getRandomAvatar(input.gender || 'OTHER', normalizedUsername),
                language: input.language || 'en',
                // If returning user (DB was reset), skip onboarding
                lastStepDone: isReturningUser ? true : false,
                welcomeDone: isReturningUser ? true : false,
            },
        });
    } catch (error: any) {
        // Handle race condition where user was created by another request concurrently
        if (error.code === 'P2002' && (error.meta?.target?.includes('id') || error.meta?.target === 'User_pkey')) {
            const existingUser = await prisma.user.findUnique({
                where: { id: input.id },
                include: { badges: true },
            });
            if (existingUser) {
                return mapToUserProfile(existingUser);
            }
        }
        throw error;
    }

    // Track signup event for new users only
    if (!isReturningUser) {
        trackEvent(user.id, 'user_signup', { gender: user.gender });
        identifyUser(user.id, {
            email: user.email,
            username: user.username,
            gender: user.gender,
        });
    }

    return mapToUserProfile(user);
}

/**
 * Get user by ID
 */
export async function getUserById(userId: string): Promise<UserProfile | null> {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { badges: true },
    });

    return user ? mapToUserProfile(user) : null;
}

/**
 * Get user by username
 */
export async function getUserByUsername(username: string): Promise<UserProfile | null> {
    const user = await prisma.user.findUnique({
        where: { username: normalizeUsername(username) },
        include: { badges: true },
    });

    return user ? mapToUserProfile(user) : null;
}

/**
 * Update user profile
 */
export async function updateUser(userId: string, input: UpdateUserInput): Promise<UserProfile> {
    // Check if new username is taken and validate weekly limit
    if (input.username) {
        const normalizedUsername = normalizeUsername(input.username);

        // Get current user to check username change limit
        const currentUser = await prisma.user.findUnique({
            where: { id: userId },
            select: { username: true, usernameChangedAt: true },
        });

        if (!currentUser) {
            const lang = await getUserLanguage(userId);
            throw NotFoundError(getErrorText(lang, 'userNotFound'));
        }

        // Check if username is actually being changed
        if (currentUser.username !== normalizedUsername) {
            // Check weekly limit
            if (currentUser.usernameChangedAt) {
                const daysSinceChange = Math.floor(
                    (Date.now() - new Date(currentUser.usernameChangedAt).getTime()) / (1000 * 60 * 60 * 24)
                );
                if (daysSinceChange < 7) {
                    const daysRemaining = 7 - daysSinceChange;
                    const lang = await getUserLanguage(userId);
                    throw BadRequestError(getErrorText(lang, 'usernameChangeLimit', { days: daysRemaining }));
                }
            }

            // Check if new username is taken
            const existing = await prisma.user.findFirst({
                where: {
                    username: normalizedUsername,
                    NOT: { id: userId },
                },
            });

            if (existing) {
                const lang = await getUserLanguage(userId);
                throw ConflictError(getErrorText(lang, 'usernameAlreadyTaken'));
            }

            input.username = normalizedUsername;
            (input as any).usernameChangedAt = new Date();
        } else {
            // Username is the same, don't update it
            delete input.username;
        }
    }

    // If gender is being updated, generate/regenerate avatar
    if (input.gender) {
        const currentUser = await prisma.user.findUnique({
            where: { id: userId },
            select: { avatarUrl: true, username: true, gender: true },
        });

        // Generate avatar if:
        // 1. User has no avatar yet (first time setting gender after registration)
        // 2. User has a DiceBear avatar and gender is changing
        if (currentUser) {
            const hasNoAvatar = !currentUser.avatarUrl;
            const isDiceBearAvatar = currentUser.avatarUrl?.includes('dicebear.com');
            const genderChanged = currentUser.gender !== input.gender;

            if (hasNoAvatar || (isDiceBearAvatar && genderChanged)) {
                // Generate avatar for the selected gender
                (input as any).avatarUrl = getRandomAvatar(input.gender as Gender, currentUser.username);
            }
        }
    }

    const user = await prisma.user.update({
        where: { id: userId },
        data: input,
        include: { badges: true },
    });

    // Invalidate language cache if language was updated
    if (input.language) {
        await redis.del(RedisKeys.userLanguage(userId));
    }

    return mapToUserProfile(user);
}

/**
 * Also leaves all competitions the user is participating in
 */
export async function deleteUser(userId: string): Promise<void> {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
            polls: {
                include: {
                    media: true,
                },
            },
        },
    });

    // If user doesn't exist, just return success (already deleted or never existed)
    if (!user) {
        logger.info({ userId }, 'User not found in database, skipping deletion');
        return;
    }

    // Leave all competitions the user is participating in
    // This handles media cleanup, ownership transfer, and Redis cleanup
    const competitionEntries = await prisma.competitionEntry.findMany({
        where: {
            userId,
            hasLeft: false,
        },
        include: {
            poll: {
                include: {
                    media: true,
                    competitionEntries: {
                        where: { hasLeft: false },
                    },
                },
            },
        },
    });

    for (const entry of competitionEntries) {
        const competition = entry.poll;
        if (!competition) continue;

        const remainingParticipants = competition.competitionEntries.filter(e => e.userId !== userId);
        const isActiveCompetition = competition.status === 'ACTIVE';

        await prisma.$transaction(async tx => {
            if (isActiveCompetition) {
                // ACTIVE competition: Mark media as left (keep for placeholder display)
                await tx.media.updateMany({
                    where: {
                        pollId: competition.id,
                        userId: userId,
                    },
                    data: {
                        hasLeft: true,
                    },
                });
            } else {
                // ACCUMULATING competition: Delete media (slot becomes available)
                await tx.media.deleteMany({
                    where: {
                        pollId: competition.id,
                        userId: userId,
                    },
                });
            }

            // Mark entry as left
            await tx.competitionEntry.update({
                where: { id: entry.id },
                data: { hasLeft: true },
            });

            // For ACCUMULATING competitions: delete poll if no participants left
            if (!isActiveCompetition && remainingParticipants.length === 0) {
                await tx.poll.delete({ where: { id: competition.id } });
            } else if (remainingParticipants.length > 0) {
                // If leaving user was the creator, transfer ownership
                if (competition.creatorId === userId && remainingParticipants[0].userId) {
                    await tx.poll.update({
                        where: { id: competition.id },
                        data: { creatorId: remainingParticipants[0].userId },
                    });
                }
            }
        });

        // If active competition, remove from discover feed
        if (isActiveCompetition) {
            await redis.zrem(RedisKeys.discoverFeed(), competition.id);
        }

        trackEvent(userId, 'competition_left', {
            pollId: competition.id,
            wasActive: isActiveCompetition,
            reason: 'account_deleted',
        });
    }

    const imagePublicIds: string[] = [];
    const videoPublicIds: string[] = [];

    // Add avatar if exists
    if (user.avatarUrl) {
        const avatarPublicId = extractPublicIdFromUrl(user.avatarUrl);
        if (avatarPublicId) {
            imagePublicIds.push(avatarPublicId);
        }
    }

    // Add all poll media
    for (const poll of user.polls) {
        for (const media of poll.media) {
            const publicId = extractPublicIdFromUrl(media.url);
            if (publicId) {
                if (media.type === 'VIDEO') {
                    videoPublicIds.push(publicId);
                } else {
                    imagePublicIds.push(publicId);
                }
            }
        }
    }

    // Update follow counts before deleting user
    // Get users the deleted user was following (their followersCount needs to decrease)
    const following = await prisma.follow.findMany({
        where: { followerId: userId },
        select: { followingId: true },
    });

    // Get users who were following the deleted user (their followingCount needs to decrease)
    const followers = await prisma.follow.findMany({
        where: { followingId: userId },
        select: { followerId: true },
    });

    // Decrement followersCount for users the deleted user was following
    if (following.length > 0) {
        await prisma.user.updateMany({
            where: { id: { in: following.map(f => f.followingId) } },
            data: { followersCount: { decrement: 1 } },
        });
    }

    // Decrement followingCount for users who were following the deleted user
    if (followers.length > 0) {
        await prisma.user.updateMany({
            where: { id: { in: followers.map(f => f.followerId) } },
            data: { followingCount: { decrement: 1 } },
        });
    }

    // Delete user from database (cascades to polls, media, etc.)
    await prisma.user.delete({
        where: { id: userId },
    });

    // Delete user from Firebase Auth (Admin SDK doesn't require re-authentication)
    try {
        await firebaseAuth.deleteUser(userId);
        logger.info({ userId }, 'Deleted user from Firebase Auth');
    } catch (firebaseError: any) {
        // Log but don't fail - user is already deleted from DB
        // User might not exist in Firebase (e.g., already deleted)
        if (firebaseError.code !== 'auth/user-not-found') {
            logger.error({ userId, err: firebaseError }, 'Failed to delete user from Firebase Auth');
        }
    }

    try {
        await Promise.all([
            imagePublicIds.length > 0 ? deleteResources(imagePublicIds) : Promise.resolve(),
            videoPublicIds.length > 0 ? deleteResources(videoPublicIds) : Promise.resolve(),
        ]);
        logger.info(
            { userId, imageCount: imagePublicIds.length, videoCount: videoPublicIds.length },
            'Deleted user media from GCS'
        );
    } catch (googleError) {
        // Log but don't fail - user is already deleted from DB
        logger.error(
            { userId, err: googleError },
            'Failed to delete some media from Google during user deletion'
        );
    }

    // Track deletion event
    trackEvent(userId, 'user_deleted', {
        mediaDeleted: imagePublicIds.length + videoPublicIds.length,
    });
}

/**
 * Get user profile with follow status
 */
export async function getUserProfile(
    userId: string,
    viewerId?: string
): Promise<UserProfile | null> {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { badges: true },
    });

    if (!user) return null;

    const profile = mapToUserProfile(user);

    // Check if viewer is following this user
    if (viewerId && viewerId !== userId) {
        const follow = await prisma.follow.findUnique({
            where: {
                followerId_followingId: {
                    followerId: viewerId,
                    followingId: userId,
                },
            },
        });
        profile.isFollowing = !!follow;
    }

    return profile;
}

/**
 * Search users by username
 */
export async function searchUsers(query: string, limit = 20): Promise<UserProfile[]> {
    const users = await prisma.user.findMany({
        where: {
            username: {
                contains: query.toLowerCase(),
                mode: 'insensitive',
            },
        },
        take: limit,
        orderBy: { followersCount: 'desc' },
        include: { badges: true },
    });

    return users.map(mapToUserProfile);
}

/**
 * Check if username is available
 */
export async function checkUsernameAvailability(username: string): Promise<boolean> {
    const normalizedUsername = normalizeUsername(username);
    const existingUser = await prisma.user.findFirst({
        where: { username: normalizedUsername },
    });
    return !existingUser;
}

import { Badge } from '@prisma/client';

/**
 * Helper to map Prisma user to UserProfile
 */
function mapToUserProfile(user: {
    id: string;
    username: string;
    bio: string | null;
    avatarUrl: string | null;
    gender: Gender;
    isVerified: boolean;
    followersCount: number;
    followingCount: number;
    pollsCount: number;
    createdAt: Date;
    lastStepDone: boolean;
    welcomeDone: boolean;
    badges?: Badge[];
    votesCount: number;
    usernameChangedAt: Date | null;
    language: string;
}): UserProfile {
    return {
        id: user.id,
        username: user.username,
        bio: user.bio,
        avatarUrl: user.avatarUrl,
        gender: user.gender,
        isVerified: user.isVerified,
        followersCount: user.followersCount,
        followingCount: user.followingCount,
        pollsCount: user.pollsCount,
        createdAt: user.createdAt,
        lastStepDone: user.lastStepDone,
        welcomeDone: user.welcomeDone,
        badges: user.badges || [],
        votesCount: user.votesCount,
        usernameChangedAt: user.usernameChangedAt,
        language: user.language,
    };
}
