// Query Keys - Centralized query key management
export const queryKeys = {
    // User queries
    user: {
        all: ['user'] as const,
        profile: () => [...queryKeys.user.all, 'profile'] as const,
        byId: (id: string) => [...queryKeys.user.all, id] as const,
    },

    // Poll queries
    polls: {
        all: ['polls'] as const,
        byUser: (userId: string) => [...queryKeys.polls.all, 'user', userId] as const,
        votedByUser: (userId: string) => [...queryKeys.polls.all, 'voted', userId] as const,
        byId: (pollId: string) => [...queryKeys.polls.all, pollId] as const,
        feed: () => [...queryKeys.polls.all, 'feed'] as const,
        comments: (pollId: string | undefined) => [...queryKeys.polls.all, pollId, 'comments'] as const,
    },

    // Follow queries
    follows: {
        all: ['follows'] as const,
        followers: (userId: string) => [...queryKeys.follows.all, 'followers', userId] as const,
        following: (userId: string) => [...queryKeys.follows.all, 'following', userId] as const,
    },

    // Chat queries
    chat: {
        all: ['chat'] as const,
        conversations: () => [...queryKeys.chat.all, 'conversations'] as const,
        messages: (conversationId: string) => [...queryKeys.chat.all, 'messages', conversationId] as const,
        unreadCount: () => [...queryKeys.chat.all, 'unread-count'] as const,
    },

    // Notification queries
    notifications: {
        all: ['notifications'] as const,
        unread: () => [...queryKeys.notifications.all, 'unread'] as const,
    },

    // Leaderboard queries
    leaderboards: {
        all: ['leaderboards'] as const,
        bestStylistsPreview: () => [...queryKeys.leaderboards.all, 'best-stylists', 'preview'] as const,
        stylist: (period: string) => [...queryKeys.leaderboards.all, 'stylist', period] as const,
        bestStylesPreview: () => [...queryKeys.leaderboards.all, 'best-styles', 'preview'] as const,
        bestStyles: (period: string) => [...queryKeys.leaderboards.all, 'best-styles', period] as const,
        championsPreview: () => [...queryKeys.leaderboards.all, 'champions', 'preview'] as const,
        championship: (period: string) => [...queryKeys.leaderboards.all, 'championship', period] as const,
    },
} as const;
