import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getAuth } from '@react-native-firebase/auth';
import { queryKeys } from './queryKeys';
import {
    getConversations,
    getMessages,
    createOrGetConversation,
    sendMessage,
    getUnreadChatCount,
    muteConversation,
    Conversation,
    Message,
} from '../client';

/**
 * Hook to fetch conversations list with infinite scrolling
 */
export function useConversations(pageSize = 20) {
    return useInfiniteQuery({
        queryKey: queryKeys.chat.conversations(),
        queryFn: async ({ pageParam }) => {
            return getConversations(pageParam, pageSize);
        },
        initialPageParam: undefined as string | undefined,
        getNextPageParam: (lastPage) => lastPage.hasMore ? lastPage.nextCursor : undefined,
        staleTime: 30 * 1000, // 30 seconds
        gcTime: 5 * 60 * 1000, // 5 minutes
        refetchOnMount: 'always', // Always refetch when entering chat list to show new conversations
        maxPages: 5, // Limit memory: keep only last 5 pages of conversations
    });
}

/**
 * Hook to fetch messages for a conversation with infinite scrolling
 */
export function useMessages(conversationId: string | undefined, pageSize = 50) {
    return useInfiniteQuery({
        queryKey: queryKeys.chat.messages(conversationId || ''),
        queryFn: async ({ pageParam }) => {
            if (!conversationId) throw new Error('Conversation ID is required');
            return getMessages(conversationId, pageParam, pageSize);
        },
        initialPageParam: undefined as string | undefined,
        getNextPageParam: (lastPage) => lastPage.hasMore ? lastPage.nextCursor : undefined,
        enabled: !!conversationId,
        staleTime: 10 * 1000, // 10 seconds - messages should be fresh
        gcTime: 5 * 60 * 1000, // 5 minutes
        refetchOnMount: 'always', // Always refetch when entering chat to get new messages
        retry: false, // Don't retry on error - fail fast for deleted conversations
        maxPages: 10, // Limit memory: keep only last 10 pages of messages (~500 messages)
    });
}

/**
 * Hook to get unread chat count
 */
export function useUnreadChatCount() {
    return useQuery({
        queryKey: queryKeys.chat.unreadCount(),
        queryFn: getUnreadChatCount,
        staleTime: 5 * 60 * 1000, // 5 minutes - socket events invalidate this when needed
        gcTime: 5 * 60 * 1000, // 5 minutes
        // No refetchInterval - unread count is updated via:
        // 1. Socket events: chat:message, chat:blocked → invalidate in SocketContext
        // 2. User actions: markAsRead → invalidate in SocketContext
        // 3. App foreground: AppState listener in NotificationHandler → invalidate
        // 4. Screen focus: ChatComponent/MessagesComponent → invalidateUnreadCount
        refetchOnMount: 'always', // Always refetch when component mounts (returning to home)
        refetchOnWindowFocus: true, // Refetch when app comes to foreground
    });
}

/**
 * Hook to create or get a conversation with another user
 */
export function useCreateConversation() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (userId: string) => createOrGetConversation(userId),
        onSuccess: () => {
            // Invalidate conversations list to include new conversation
            queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversations() });
        },
    });
}

/**
 * Hook to send a message in a conversation
 */
export function useSendMessage() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ conversationId, content }: { conversationId: string; content: string }) =>
            sendMessage(conversationId, content),
        onMutate: async ({ conversationId, content }) => {
            // Cancel outgoing refetches
            await queryClient.cancelQueries({ queryKey: queryKeys.chat.messages(conversationId) });

            // Snapshot previous messages
            const previousMessages = queryClient.getQueryData(queryKeys.chat.messages(conversationId));

            // Optimistically add the new message
            queryClient.setQueryData(queryKeys.chat.messages(conversationId), (old: any) => {
                if (!old?.pages?.[0]) return old;

                const auth = getAuth();
                const currentUserId = auth.currentUser?.uid || '';
                const tempId = `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

                const tempMessage: Message & { status?: string } = {
                    id: tempId,
                    senderId: currentUserId,
                    receiverId: '',
                    content,
                    isRead: false, // Not read by receiver yet
                    createdAt: new Date().toISOString(),
                    status: 'sending'
                };

                return {
                    ...old,
                    pages: [
                        {
                            ...old.pages[0],
                            data: [...old.pages[0].data, tempMessage],
                        },
                        ...old.pages.slice(1),
                    ],
                };
            });

            return { previousMessages, conversationId };
        },
        onSuccess: (newMessage, { conversationId }, context) => {
            // Manually update the cache with the real message from backend
            queryClient.setQueryData(queryKeys.chat.messages(conversationId), (old: any) => {
                if (!old?.pages) return old;

                // Find the temporary message we added in onMutate
                // It will be the last one in the newest page (page 0)
                const newPages = [...old.pages];
                const newestPage = { ...newPages[0] };
                const messages = [...newestPage.data];


                const filteredData = messages.filter(m => !m.id.startsWith('temp-') && (m as any).status !== 'sending');

                // Add the confirmed message
                newestPage.data = [...filteredData, newMessage];
                newPages[0] = newestPage;

                return {
                    ...old,
                    pages: newPages,
                };
            });

            // Also update the conversation last message
            queryClient.setQueryData(queryKeys.chat.conversations(), (old: any) => {
                if (!old?.pages) return old;

                return {
                    ...old,
                    pages: old.pages.map((page: any) => ({
                        ...page,
                        data: page.data.map((conv: any) =>
                            conv.id === conversationId
                                ? {
                                    ...conv,
                                    lastMessage: newMessage.content,
                                    lastMessageAt: newMessage.createdAt,
                                    // Move to top? (would require reordering, but let's just update content for now)
                                }
                                : conv
                        ),
                    })),
                };
            });

        },
        onError: (err, { conversationId }, context) => {
            // Rollback on error
            if (context?.previousMessages) {
                queryClient.setQueryData(
                    queryKeys.chat.messages(conversationId),
                    context.previousMessages
                );
            }
        },
    });
}

/**
 * Hook to mute/unmute a conversation
 */
export function useMuteConversation() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ conversationId, muted }: { conversationId: string; muted: boolean }) =>
            muteConversation(conversationId, muted),
        onSuccess: () => {
            // Invalidate conversations list to update mute status
            queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversations() });
        },
    });
}

/**
 * Helper to get all conversations from infinite query data
 */
export function getAllConversations(
    data: ReturnType<typeof useConversations>['data']
): Conversation[] {
    if (!data?.pages) return [];
    return data.pages.flatMap(page => page.data);
}

/**
 * Helper to get all messages from infinite query data
 * Pages come in order: [newest page, ..., oldest page]
 * Each page contains messages in chronological order (oldest first within page)
 * For inverted FlatList, we need: oldest messages first in the array
 * So we reverse the pages order before flattening
 */
export function getAllMessages(
    data: ReturnType<typeof useMessages>['data']
): Message[] {
    if (!data?.pages) return [];
    // Reverse pages so oldest page comes first, then flatten
    return [...data.pages].reverse().flatMap(page => page.data);
}

/**
 * Hook to invalidate chat caches
 */
export function useInvalidateChat() {
    const queryClient = useQueryClient();

    return {
        invalidateConversations: () => {
            queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversations() });
        },
        invalidateMessages: (conversationId: string) => {
            queryClient.invalidateQueries({ queryKey: queryKeys.chat.messages(conversationId) });
        },
        invalidateUnreadCount: () => {
            // Use refetchQueries to force immediate refetch, not just mark as stale
            queryClient.refetchQueries({ queryKey: queryKeys.chat.unreadCount() });
        },
        invalidateAll: () => {
            queryClient.invalidateQueries({ queryKey: queryKeys.chat.all });
        },
    };
}
