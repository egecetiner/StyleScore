import { z } from 'zod';
import { Gender, PollType } from '@prisma/client';

// ============ User Schemas ============

export const createUserSchema = z.object({
    email: z.string().email(),
    username: z
        .string()
        .min(3)
        .max(30)
        .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
    gender: z.nativeEnum(Gender).optional(),
    avatarUrl: z.string().url().optional(),
    firebaseCreatedAt: z.string().datetime().optional(),  // ISO date string
});

export const updateUserSchema = z.object({
    username: z
        .string()
        .min(3)
        .max(30)
        .regex(/^[a-zA-Z0-9_]+$/)
        .optional(),
    bio: z.string().max(500).optional(),
    avatarUrl: z.string().url().optional(),
    gender: z.nativeEnum(Gender).optional(),
    lastStepDone: z.boolean().optional(),
    welcomeDone: z.boolean().optional(),
});

// ============ Poll Schemas ============

export const createMediaSchema = z.object({
    url: z.string().url(),
    type: z.enum(['IMAGE', 'VIDEO']),
    order: z.number().int().min(0).optional(),
    userId: z.string().optional(),
});

export const createPollSchema = z.object({
    type: z.nativeEnum(PollType),
    title: z.string().min(1).max(200).optional(),
    commentsAllowed: z.boolean().optional().default(true),
    goProfileAllowed: z.boolean().optional().default(true),
    media: z.array(createMediaSchema).min(1).max(4),
    expiresAt: z.string().datetime().optional(),
});

// Vote choice schemas
export const hotOrNotChoiceSchema = z.object({
    choice: z.enum(['HOT', 'NOT']),
});

export const bestPieceChoiceSchema = z.object({
    rankings: z.object({
        first: z.number().int().min(0).max(3),
        second: z.number().int().min(0).max(3),
        third: z.number().int().min(0).max(3),
        fourth: z.number().int().min(0).max(3),
    }),
});

export const rateItChoiceSchema = z.object({
    ratings: z.array(
        z.object({
            mediaIndex: z.number().int().min(0),
            score: z.number().int().min(1).max(5),
        })
    ),
});

export const competitionChoiceSchema = z.object({
    rankings: z.array(z.number().int().min(0).max(3)).length(4),
});

export const voteSchema = z.object({
    pollId: z.string(),
    choice: z.union([
        hotOrNotChoiceSchema,
        bestPieceChoiceSchema,
        rateItChoiceSchema,
        competitionChoiceSchema,
    ]),
    source: z.enum(['home_feed']).optional(),
});

// ============ Comment Schemas ============

export const createCommentSchema = z.object({
    pollId: z.string(),
    content: z.string().min(1).max(1000),
});

// ============ Message Schemas ============

export const sendMessageSchema = z.object({
    receiverId: z.string(),
    content: z.string().min(1).max(5000),
});

// ============ Pagination Schemas ============

export const paginationSchema = z.object({
    cursor: z.string().optional(),
    limit: z.string().transform(Number).pipe(z.number().int().min(1).max(50)).optional(),
});

export const feedQuerySchema = paginationSchema.extend({
    type: z.nativeEnum(PollType).optional(),
});

// ============ ID Params Schema ============

export const idParamSchema = z.object({
    id: z.string(),
});

export const usernameParamSchema = z.object({
    username: z.string(),
});
