import { useEffect } from 'react';
import { OneSignal } from 'react-native-onesignal';
import { router } from 'expo-router';
import { useToast } from '@/context/ToastContext';
import { getChatScreenState } from '@/utils/chatScreenState';

/**
 * Handles OneSignal foreground notifications as in-app toasts.
 * Must be rendered inside ToastProvider.
 *
 * Rules:
 * - Always suppress the OS push banner when app is in foreground
 * - On chats list screen → no toast
 * - On messages screen with sender X → no toast from X, but toast from others
 * - On any other screen → show toast
 * - Tapping toast → navigate to that chat
 */
export default function NotificationHandler() {
    const { showToast } = useToast();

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
            } | undefined;

            const chatState = getChatScreenState();

            // On chats list → suppress completely
            if (chatState?.screen === 'chats') return;

            // On messages screen:
            // Suppress ONLY if the notification comes from the person we are currently chatting with.
            // Let notifications from OTHER users show as toasts.
            if (chatState?.screen === 'messages') {
                if (data?.senderId && chatState.userId === data?.senderId) {
                    return;
                }
            }

            // Show in-app toast with tap-to-navigate
            const title = event.notification.title || '';
            const body = event.notification.body || '';

            showToast(body, {
                title,
                variant: 'info',
                duration: 4000,
                category: 'chat_message', // Prevent stacking: replace existing chat toast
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
        };

        OneSignal.Notifications.addEventListener('foregroundWillDisplay', handleForegroundNotification);

        return () => {
            OneSignal.Notifications.removeEventListener('foregroundWillDisplay', handleForegroundNotification);
        };
    }, [showToast]);

    return null;
}
