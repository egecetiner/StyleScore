import { useEffect } from 'react';
import { OneSignal } from 'react-native-onesignal';
import { router } from 'expo-router';
import { useToast } from '@/context/ToastContext';
import { getChatScreenState } from '@/utils/chatScreenState';
import { DeviceEventEmitter, AppState } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/queries/queryKeys';

/**
 * Handles OneSignal foreground notifications as in-app toasts.
 * Must be rendered inside ToastProvider.
 *
 * Rules:
 * - Always suppress the OS push banner when app is in foreground
 * - Chat notifications:
 *   - On chats list screen → no toast
 *   - On messages screen with sender X → no toast from X, but toast from others
 *   - On any other screen → show toast
 * - Non-chat notifications (follow, comment, vote, competition, badge):
 *   - Always show toast → tap navigates to notifications screen
 */
export default function NotificationHandler() {
    const { showToast } = useToast();
    const queryClient = useQueryClient();

    // Refresh badges when app comes to foreground
    useEffect(() => {
        const subscription = AppState.addEventListener('change', (nextAppState) => {
            if (nextAppState === 'active') {
                console.log('App active - refreshing badges');
                queryClient.invalidateQueries({ queryKey: queryKeys.notifications.unread() });
                queryClient.invalidateQueries({ queryKey: queryKeys.chat.unreadCount() });
            }
        });

        return () => {
            subscription.remove();
        };
    }, [queryClient]);

    useEffect(() => {
        const handleForegroundNotification = (event: {
            preventDefault: () => void;
            notification: {
                title?: string;
                body?: string;
                additionalData?: object;
            };
        }) => {
            // Always suppress the native push banner in foreground
            event.preventDefault();

            const data = event.notification.additionalData as {
                type?: string;
                senderId?: string;
                senderUsername?: string;
                senderAvatarUrl?: string;
                conversationId?: string;
                // Non-chat notification fields
                actorId?: string;
                actorUsername?: string;
                actorAvatarUrl?: string;
                notificationId?: string;
                pollId?: string;
                commentId?: string;
                // Badge notification fields
                category?: string;
                period?: string;
                placement?: number;
                badgeType?: string;
            } | undefined;

            const notificationType = data?.type || '';

            // ─── Chat Notifications ───
            if (notificationType === 'single_chat' || notificationType === 'multi_chat' || notificationType === 'NEW_MESSAGE') {
                const chatState = getChatScreenState();

                // On chats list → suppress completely
                if (chatState?.screen === 'chats') return;

                // On messages screen: suppress only if from same sender
                if (chatState?.screen === 'messages') {
                    if (data?.senderId && chatState.userId === data?.senderId) {
                        return;
                    }
                }

                const title = event.notification.title || '';
                const body = event.notification.body || '';

                showToast(body, {
                    title,
                    variant: 'info',
                    duration: 4000,
                    category: 'chat_message',
                    image: data?.senderAvatarUrl,
                    onPress: () => {
                        if (data?.type === 'single_chat' && data?.senderId) {
                            router.navigate({
                                pathname: '/(chats)/messages',
                                params: {
                                    conversationId: data.conversationId || '',
                                    username: data.senderUsername || '',
                                    userId: data.senderId,
                                },
                            });
                        } else if (data?.type === 'multi_chat') {
                            router.navigate('/(chats)/chat');
                        }
                    },
                });
                return;
            }

            // ─── Non-Chat Notifications (follow, comment, vote, competition, badge) ───
            // Special handling for BADGE_EARNED -> Show celebration modal instead of toast
            if (notificationType === 'BADGE_EARNED') {
                DeviceEventEmitter.emit('badge:celebration', {
                    category: data?.category,
                    period: data?.period,
                    placement: data?.placement ? Number(data.placement) : undefined,
                    badgeType: data?.badgeType,
                });
                // Refresh notification badge count
                queryClient.invalidateQueries({ queryKey: queryKeys.notifications.unread() });
                // Refresh user profile to show new badge
                queryClient.invalidateQueries({ queryKey: queryKeys.user.profile() });
                return; // Don't show toast if we show the modal
            }

            const title = event.notification.title || '';
            const body = event.notification.body || '';

            showToast(body, {
                title,
                variant: 'info',
                duration: 4000,
                category: 'notification',
                image: data?.actorAvatarUrl,
                onPress: () => {
                    // FIRST_FOLLOWER → go to actor's profile
                    if (notificationType === 'FIRST_FOLLOWER' && data?.actorId) {
                        router.navigate('/(tabs)/(profile)/profile');
                        // Poll-based instant notifications → own profile (poll is there)
                    } else if (['FIRST_COMMENT', 'FIRST_VOTE', 'VIP_COMMENT', 'COMPETITION_READY'].includes(notificationType)) {
                        router.navigate('/(tabs)/(profile)/profile');
                        // Badge & re-engagement → home
                    } else if (notificationType === 're_engagement') {
                        router.navigate('/(tabs)/(profile)/profile');
                        // Batch & evening digest → notifications
                    } else {
                        router.navigate('/notifications');
                    }
                },
            });

            // Refresh notification badge count for all non-chat notifications
            queryClient.invalidateQueries({ queryKey: queryKeys.notifications.unread() });

            // COMPETITION_READY, FIRST_COMMENT, VIP_COMMENT, FIRST_VOTE, BATCH, EVENING_DIGEST → refresh polls
            // This ensures potential updated vote/comment counts or competition status are shown immediately
            if (['COMPETITION_READY', 'FIRST_COMMENT', 'VIP_COMMENT', 'FIRST_VOTE', 'BATCH', 'EVENING_DIGEST'].includes(notificationType)) {
                queryClient.invalidateQueries({ queryKey: queryKeys.polls.all });
            }
        };

        OneSignal.Notifications.addEventListener('foregroundWillDisplay', handleForegroundNotification);

        return () => {
            OneSignal.Notifications.removeEventListener('foregroundWillDisplay', handleForegroundNotification);
        };
    }, [showToast, queryClient]);

    return null;
}
