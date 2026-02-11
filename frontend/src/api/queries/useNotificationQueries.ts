import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from './queryKeys';
import {
    getNotifications,
    getUnreadNotificationCount,
    markNotificationRead,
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
        queryFn: getUnreadNotificationCount,
    });
};

/**
 * Mark a single notification as read
 */
export const useMarkNotificationRead = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (notificationId: string) => markNotificationRead(notificationId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });
            queryClient.invalidateQueries({ queryKey: queryKeys.notifications.unread() });
        },
    });
};

/**
 * Mark all notifications as read
 */
export const useMarkAllNotificationsRead = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: markAllNotificationsRead,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });
            queryClient.invalidateQueries({ queryKey: queryKeys.notifications.unread() });
        },
    });
};
