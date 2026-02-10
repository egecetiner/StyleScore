import type { FastifyRequest, FastifyReply } from 'fastify';
import type { Gender, PollType, PollStatus, Badge } from '@prisma/client';

// ============ API Request Types ============

export interface AuthenticatedRequest extends FastifyRequest {
    user: {
        uid: string;
        email?: string;
    };
}

// ============ API Response Types ============

export interface ApiResponse<T = unknown> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
}

export interface PaginatedResponse<T> {
    items: T[];
    nextCursor: string | null;
    hasMore: boolean;
    total?: number;
}

// ============ User Types ============

export interface CreateUserInput {
    id: string; // Firebase UID
    email: string;
    username: string;
    gender?: Gender;
    avatarUrl?: string;
    language?: string;
}

export interface UpdateUserInput {
    username?: string;
    bio?: string;
    avatarUrl?: string;
    gender?: Gender;
    language?: string;
}

export interface UserProfile {
    id: string;
    username: string;
    bio: string | null;
    avatarUrl: string | null;
    gender: Gender;
    isVerified: boolean;
    followersCount: number;
    followingCount: number;
    pollsCount: number;
    isFollowing?: boolean;
    createdAt: Date;
    lastStepDone: boolean;
    welcomeDone: boolean;
    badges: Badge[];
    votesCount: number;
    usernameChangedAt: Date | null;
    language: string;
}

// ============ Poll Types ============

export interface CreatePollInput {
    type: PollType;
    title?: string;
    commentsAllowed?: boolean;
    goProfileAllowed?: boolean;
    media: CreateMediaInput[];
}

export interface CreateMediaInput {
    url: string;
    type: 'IMAGE' | 'VIDEO';
    order?: number;
    userId?: string; // For competition polls
    goProfileAllowed?: boolean; // For competition: participant's profile visibility setting
    thumbnail?: string; // Thumbnail URL for video media
}

export interface VoteInput {
    pollId: string;
    choice: HotOrNotChoice | BestPieceChoice | RateItChoice | CompetitionChoice;
    source?: 'home_feed' | 'other_profile'; // Track vote source for stylist points
}

// Vote choice types
export interface HotOrNotChoice {
    choice: 'HOT' | 'NOT';
}

export interface BestPieceChoice {
    choiceIndex: number;  // 0, 1, 2, or 3 - index of the selected media
}

export interface RateItChoice {
    rating: number; // 1-10
}

export interface CompetitionChoice {
    rankings: number[]; // Order of media indices [0, 2, 1, 3]
}

// ============ Comment Types ============

export interface CreateCommentInput {
    pollId: string;
    content: string;
}

// ============ Message Types ============

export interface SendMessageInput {
    receiverId: string;
    content: string;
}

// ============ Feed Types ============

export interface FeedQuery {
    cursor?: string;
    limit?: number;
    type?: PollType;
}

// ============ Socket Event Types ============

export interface SocketAuthPayload {
    token: string;
}

export interface ChatMessagePayload {
    receiverId: string;
    content: string;
    tempId?: string; // Client-side ID for optimistic UI
}

export interface TypingPayload {
    conversationId: string;
    isTyping: boolean;
}

export interface MessageAckPayload {
    messageId: string;
    tempId?: string;
    status: 'sent' | 'delivered' | 'read';
}

// ============ Notification Types ============

export interface NotificationData {
    pollId?: string;
    userId?: string;
    badgeId?: string;
    messageId?: string;
}

// Re-export Prisma types
export type { Gender, PollType, PollStatus, Badge } from '@prisma/client';
