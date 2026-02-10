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
    avatarUrl: z.string().url().nullable().optional(),
    firebaseCreatedAt: z.string().datetime().optional(),  // ISO date string
    language: z.string().min(2).max(5).optional(),
});

export const updateUserSchema = z.object({
    username: z
        .string()
        .min(3)
        .max(30)
        .regex(/^[a-zA-Z0-9_]+$/)
        .optional(),
    bio: z.string().max(500).optional(),
    avatarUrl: z.string().url().nullable().optional(),
    gender: z.nativeEnum(Gender).optional(),
    lastStepDone: z.boolean().optional(),
    welcomeDone: z.boolean().optional(),
    language: z.string().min(2).max(5).optional(),
});

// ============ Poll Schemas ============

export const createMediaSchema = z.object({
    url: z.string().url(),
    type: z.enum(['IMAGE', 'VIDEO']),
    order: z.number().int().min(0).optional(),
    userId: z.string().optional(),
    thumbnail: z.string().url().optional(),
});

export const createPollSchema = z.object({
    type: z.nativeEnum(PollType),
    title: z.string().min(1).max(200).optional(),
    commentsAllowed: z.boolean().optional().default(true),
    goProfileAllowed: z.boolean().optional().default(true),
    media: z.array(createMediaSchema).min(1).max(4),
});

// Vote choice schemas
export const hotOrNotChoiceSchema = z.object({
    choice: z.enum(['HOT', 'NOT']),
});

export const bestPieceChoiceSchema = z.object({
    choiceIndex: z.number().int().min(0).max(3),
});

export const rateItChoiceSchema = z.object({
    rating: z.number().int().min(1).max(10),
});

export const competitionChoiceSchema = z.object({
    rankings: z.array(z.number().int().min(0).max(3)).length(4),
});

export const voteSchema = z.object({
    choice: z.union([
        hotOrNotChoiceSchema,
        bestPieceChoiceSchema,
        rateItChoiceSchema,
        competitionChoiceSchema,
    ]),
    source: z.enum(['home_feed', 'other_profile']).optional(),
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
    pollTypes: z.string().optional(), // Comma-separated poll types
    creatorGenders: z.string().optional(), // Comma-separated genders
});

// ============ ID Params Schema ============

export const idParamSchema = z.object({
    id: z.string(),
});

export const usernameParamSchema = z.object({
    username: z.string(),
});
