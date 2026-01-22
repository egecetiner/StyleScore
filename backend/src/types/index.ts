import type { FastifyRequest, FastifyReply } from 'fastify';
import type { Gender, PollType, PollStatus } from '@prisma/client';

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
    displayName?: string;
    gender?: Gender;
    avatarUrl?: string;
}

export interface UpdateUserInput {
    username?: string;
    displayName?: string;
    bio?: string;
    avatarUrl?: string;
    gender?: Gender;
}

export interface UserProfile {
    id: string;
    username: string;
    displayName: string | null;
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
}

// ============ Poll Types ============

export interface CreatePollInput {
    type: PollType;
    title?: string;
    commentsAllowed?: boolean;
    messagesAllowed?: boolean;
    media: CreateMediaInput[];
    expiresAt?: Date;
}

export interface CreateMediaInput {
    url: string;
    type: 'IMAGE' | 'VIDEO';
    order?: number;
    userId?: string; // For competition polls
}

export interface VoteInput {
    pollId: string;
    choice: HotOrNotChoice | BestPieceChoice | RateItChoice | CompetitionChoice;
}

// Vote choice types
export interface HotOrNotChoice {
    choice: 'HOT' | 'NOT';
}

export interface BestPieceChoice {
    rankings: {
        first: number;
        second: number;
        third: number;
        fourth: number;
    };
}

export interface RateItChoice {
    ratings: Array<{
        mediaIndex: number;
        score: number; // 1-5
    }>;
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
export type { Gender, PollType, PollStatus } from '@prisma/client';
