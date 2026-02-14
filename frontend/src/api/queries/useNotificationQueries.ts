import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from './queryKeys';
import {
    getNotifications,
    getUnreadNotificationCount,
    markAllNotificationsRead,
    NotificationItem,
} from '../client';

/**
 * Fetch paginated notifications
 */
export const useNotifications = () => {
    return useInfiniteQuery({
        queryKey: queryKeys.notifications.all,
        queryFn: ({ pageParam }: { pageParam: string | undefined }) =>
            getNotifications(pageParam),
        initialPageParam: undefined as string | undefined,
        getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    });
};

/**
 * Fetch unread notification count (for badge dot)
 */
export const useUnreadNotificationCount = () => {
    return useQuery({
        queryKey: queryKeys.notifications.unread(),
        queryFn: getUnreadNotificationCount,
        refetchOnWindowFocus: true,
    });
};

/**
 * Mark all notifications as read
 */
export const useMarkAllNotificationsRead = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: markAllNotificationsRead,
        onMutate: async () => {
            // Cancel any outgoing refetches
            await queryClient.cancelQueries({ queryKey: queryKeys.notifications.unread() });

            // Snapshot the previous value
            const previousUnreadCount = queryClient.getQueryData(queryKeys.notifications.unread());

            // Optimistically update to 0
            queryClient.setQueryData(queryKeys.notifications.unread(), 0);

            // Return a context object with the snapshotted value
            return { previousUnreadCount };
        },
        onError: (err, newTodo, context) => {
            queryClient.setQueryData(
                queryKeys.notifications.unread(),
                context?.previousUnreadCount
            );
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });
            queryClient.invalidateQueries({ queryKey: queryKeys.notifications.unread() });
        },
    });
};
