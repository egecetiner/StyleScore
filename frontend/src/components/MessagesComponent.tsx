import { useThemeColor } from "@/hooks/useThemeColor";
import { useTranslation } from "react-i18next";
import { AntDesign, Ionicons, EvilIcons } from "@expo/vector-icons";
import { useCallback, useRef, useState, useMemo, useEffect } from "react";
import {
    StyleSheet,
    TextInput,
    View,
    Text,
    Platform,
    KeyboardAvoidingView,
    Pressable,
    FlatList,
    ActivityIndicator,
    DeviceEventEmitter,
    NativeSyntheticEvent,
    NativeScrollEvent,
    Animated,
    AppState,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useToast } from "@/context/ToastContext";
import {
    BottomSheetBackdrop,
    BottomSheetModal,
    BottomSheetView,
} from "@gorhom/bottom-sheet";
import SettingsContent from "@/components/Polls/BottomSheetContents/SettingsContent";
import * as Haptics from "expo-haptics";
import { BottomSheetSettingsType } from "@/utils/types";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMessages, useSendMessage, getAllMessages, useInvalidateChat, useCreateConversation } from "@/api/queries/useChatQueries";
import { useAuthContext } from "@/context/AuthContext";
import { Message, createOrGetConversation } from "@/api/client";
import { useSocket } from "@/context/SocketContext";
import { setChatScreenState } from "@/utils/chatScreenState";

// Extended message type for optimistic updates with status
interface MessageWithStatus extends Message {
    status?: 'sending' | 'sent' | 'failed';
}

export default function MessagesComponent() {
    const { t } = useTranslation();
    const { conversationId: initialConversationId, userId: otherUserId } = useLocalSearchParams<{ conversationId?: string; userId: string }>();
    const [conversationId, setConversationId] = useState<string | undefined>(initialConversationId);
    const { userData } = useAuthContext();
    const { markAsRead } = useSocket();
    const { invalidateConversations, invalidateUnreadCount, invalidateMessages } = useInvalidateChat();
    const { showToast } = useToast();

    const backgroundColor = useThemeColor("background");
    const buttonBackground = useThemeColor("buttonInsideInput");
    const inputBackground = useThemeColor("inputBackground");
    const borderColor = useThemeColor("borderColor");
    const senderChatMessages = useThemeColor("senderChatMessages");
    const userChatMessages = useThemeColor("userChatMessages");
    const bottomSheetBackground = useThemeColor("bottomSheetBackground");
    const textColor = useThemeColor("text");

    const [message, setMessage] = useState<string>("");
    const messageRef = useRef<BottomSheetModal>(null);
    const flatListRef = useRef<FlatList>(null);
    const [messageSettings, setMessageSettings] = useState<any>(undefined);
    const [newMessageCount, setNewMessageCount] = useState(0);
    const isNearBottomRef = useRef(true);
    const insets = useSafeAreaInsets();

    const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage, error } = useMessages(conversationId);
    const sendMessageMutation = useSendMessage();
    const createConversationMutation = useCreateConversation();

    // Auto-fetch conversationId when navigating from Other Profile (no conversationId passed)
    useEffect(() => {
        if (!conversationId && otherUserId) {
            createOrGetConversation(otherUserId)
                .then((conversation) => {
                    setConversationId(conversation.id);
                })
                .catch((err) => {
                    // Conversation doesn't exist yet — that's fine, will be created on first message
                    console.debug('No existing conversation found:', err);
                });
        }
    }, []);

    // Track messages screen for push notification suppression
    useEffect(() => {
        if (otherUserId) {
            setChatScreenState({ screen: 'messages', userId: otherUserId });
        }
        return () => setChatScreenState(null);
    }, [otherUserId]);

    const messages = useMemo(() => {
        let allMessages = getAllMessages(data) as MessageWithStatus[];

        // Filter duplicates just in case (e.g. multiple pessimistic updates)
        const seen = new Set();
        allMessages = allMessages.filter(msg => {
            if (seen.has(msg.id)) return false;
            seen.add(msg.id);
            return true;
        });

        // Reverse for inverted FlatList (newest at bottom)
        return [...allMessages].reverse();
    }, [data]);

    // Handle error (403 blocked, 404 not found, etc.) - navigate back and refresh chat list
    useEffect(() => {
        if (error) {
            router.back();
            showToast(t("profileNotFound"), { variant: "error" });
            // Refresh chat list to remove deleted conversation
            invalidateConversations();
        }
    }, [error, t]);

    // Listen for socket blocked event - if blocker is the person we're chatting with, exit immediately
    useEffect(() => {
        const subscription = DeviceEventEmitter.addListener('chat:blocked', (data: { blockerUserId: string }) => {
            if (data.blockerUserId === otherUserId) {
                router.back();
                showToast(t("profileNotFound"), { variant: "error" });
            }
        });

        return () => {
            subscription.remove();
        };
    }, [otherUserId, t, showToast]);

    // Listen for new messages from socket and show new message count if not near bottom
    useEffect(() => {
        const subscription = DeviceEventEmitter.addListener('chat:newMessage', (data: { senderId: string }) => {
            // If the message is from the other user and we're not near the bottom, increment count
            if (data.senderId === otherUserId && !isNearBottomRef.current) {
                setNewMessageCount(prev => prev + 1);
            }
        });

        return () => {
            subscription.remove();
        };
    }, [otherUserId]);

    // Get the other user's ID from messages or params
    const otherUserIdFromMessages = useMemo(() => {
        if (otherUserId) return otherUserId;
        // Find the first message from someone else (not us)
        const otherMessage = messages.find(m => m.senderId !== userData?.id);
        return otherMessage?.senderId || null;
    }, [messages, userData?.id, otherUserId]);

    // Mark messages as read when entering the conversation and refresh unread count
    useEffect(() => {
        // Only run this logic if the app is active
        const checkAndMarkRead = () => {
            if (AppState.currentState !== 'active') return;

            // Always invalidate unread count when entering chat to sync with backend
            invalidateUnreadCount();
            // Also invalidate messages cache to get fresh data (handles deleted user messages)
            if (conversationId) {
                invalidateMessages(conversationId);
            }

            if (otherUserIdFromMessages && messages.length > 0) {
                // Check if there are any unread messages from the other user
                const hasUnread = messages.some(m => m.senderId === otherUserIdFromMessages && !m.isRead);
                if (hasUnread) {
                    markAsRead(otherUserIdFromMessages);
                    // Invalidate conversations cache to update unreadCount
                    invalidateConversations();
                }
            }
        };

        checkAndMarkRead();

        // Listen for AppState changes to mark as read when returning to foreground
        const subscription = AppState.addEventListener('change', (nextAppState) => {
            if (nextAppState === 'active') {
                checkAndMarkRead();
            }
        });

        return () => {
            subscription.remove();
        };
    }, [otherUserIdFromMessages, messages, markAsRead, conversationId]);

    const handleDismissReport = () => {
        setMessageSettings(undefined);
        messageRef.current?.dismiss();
    };

    const renderBackdrop = useCallback(
        (props: any) => (
            <BottomSheetBackdrop
                {...props}
                disappearsOnIndex={-1}
                appearsOnIndex={0}
                pressBehavior="close"
            />
        ),
        []
    );

    // Convert UTC timestamp to local time and format
    const formatTime = (timestamp: string) => {
        const date = new Date(timestamp);
        // getHours/getMinutes already return local time
        const hours = date.getHours().toString().padStart(2, '0');
        const minutes = date.getMinutes().toString().padStart(2, '0');
        return `${hours}:${minutes}`;
    };

    // Check if two dates are on the same day in local time
    const isSameDay = (date1: Date, date2: Date) => {
        return date1.toDateString() === date2.toDateString();
    };

    const formatDateHeader = (timestamp: string) => {
        const messageDate = new Date(timestamp);
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        // Check if today
        if (isSameDay(messageDate, today)) {
            return t("chat.today");
        }

        // Check if yesterday
        if (isSameDay(messageDate, yesterday)) {
            return t("chat.yesterday");
        }

        // Check if within last week
        const diffTime = today.getTime() - messageDate.getTime();
        const diffDays = diffTime / (1000 * 60 * 60 * 24);

        if (diffDays < 7) {
            const dayNames = t("chat.days", { returnObjects: true }) as string[];
            // getDay() is local
            return dayNames[messageDate.getDay()];
        }

        // Show full date with month names for older messages
        const day = messageDate.getDate();
        const monthNames = t("chat.months", { returnObjects: true }) as string[];
        const month = monthNames[messageDate.getMonth()];
        const year = messageDate.getFullYear();
        return `${day} ${month} ${year}`;
    };

    const shouldShowDateHeader = (currentItem: Message, prevItem: Message | undefined) => {
        if (!prevItem) return true; // Always show for the oldest item (which renders last in inverted list/top of screen)

        const currentDate = new Date(currentItem.createdAt);
        const prevDate = new Date(prevItem.createdAt);

        return !isSameDay(currentDate, prevDate);
    };

    // Render message status icon
    const renderStatusIcon = (item: MessageWithStatus, isMyMessage: boolean) => {
        if (!isMyMessage) return null; // Only show status for own messages

        // Check for temporary/sending status
        if (item.id.startsWith('temp-') || item.status === 'sending') {
            return (
                <Ionicons
                    name="checkmark-outline"
                    size={14}
                    color={textColor}
                    style={styles.statusIcon}
                />
            );
        }

        // Check for failed status
        if (item.status === 'failed') {
            return (
                <EvilIcons
                    name="clock"
                    size={12}
                    color={textColor}
                    style={styles.statusIcon}
                />
            );
        }

        // Message is read - blue double checkmark
        if (item.isRead) {
            return (
                <Ionicons
                    name="checkmark-done-outline"
                    size={14}
                    color="#34B7F1"
                    style={[styles.statusIcon, { opacity: 0.7 }]}
                />
            );
        }

        // Message is sent - gray double checkmark
        return (
            <Ionicons
                name="checkmark-done-outline"
                size={14}
                color={textColor}
                style={[styles.statusIcon, { opacity: 0.6 }]}
            />
        );
    };

    const handleSendMessage = useCallback(async () => {
        if (!message.trim() || !otherUserId) return;

        // If we don't have a conversationId yet, create the conversation first
        let activeConversationId = conversationId;
        if (!activeConversationId) {
            try {
                const conversation = await createConversationMutation.mutateAsync(otherUserId);
                activeConversationId = conversation.id;
                setConversationId(activeConversationId);
            } catch (error) {
                console.error("Error creating conversation:", error);
                showToast(t("profileNotFound"), { variant: "error" });
                router.back();
                return;
            }
        }

        sendMessageMutation.mutate(
            { conversationId: activeConversationId, content: message.trim() },
            {
                onSuccess: () => {
                    setMessage("");
                    // Scroll to bottom after sending message
                    setTimeout(() => {
                        flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
                    }, 100);
                },
                onError: (error: any) => {
                    // Check if it's a 404 (user not found) or 403 (blocked) error
                    if (error?.message?.includes('404') || error?.message?.includes('403') ||
                        error?.message?.includes('not found') || error?.message?.includes('Cannot send')) {
                        router.back();
                        showToast(t("profileNotFound"), { variant: "error" });
                        invalidateConversations();
                    }
                },
            }
        );
    }, [message, conversationId, otherUserId, sendMessageMutation, createConversationMutation, t, showToast, invalidateConversations]);

    // Handle scroll to detect if user is near bottom
    const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
        const offsetY = event.nativeEvent.contentOffset.y;
        // In inverted list, offset 0 means we're at the bottom (newest messages)
        const nearBottom = offsetY < 100;
        isNearBottomRef.current = nearBottom;
        if (nearBottom) {
            setNewMessageCount(0);
        }
    }, []);

    // Scroll to bottom (newest messages)
    const scrollToBottom = useCallback(() => {
        flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
        setNewMessageCount(0);
    }, []);

    const handleLoadMore = useCallback(() => {
        if (hasNextPage && !isFetchingNextPage) {
            fetchNextPage();
        }
    }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

    const buttonContainerPadding = Platform.OS === 'android' && insets.bottom >= 30 ? insets.bottom - 20 : 0;

    // Only show loading if we have a conversationId and it's actually loading
    // If no conversationId, we show empty chat (for new conversations from profile)
    if (isLoading && conversationId) {
        return (
            <View style={[styles.container, styles.centered, { backgroundColor }]}>
                <ActivityIndicator size="large" color={textColor} />
            </View>
        );
    }

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            keyboardVerticalOffset={-20}
            style={{ flex: 1, backgroundColor: backgroundColor, paddingBottom: buttonContainerPadding }}
        >
            <FlatList
                ref={flatListRef}
                inverted={true}
                contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 12, flexGrow: 1 }}
                data={messages}
                keyExtractor={(item) => item.id}
                onEndReached={handleLoadMore}
                onEndReachedThreshold={0.5}
                onScroll={handleScroll}
                scrollEventThrottle={100}
                refreshControl={undefined} // Ensure no refresh control is active
                ListEmptyComponent={() => (
                    <View style={styles.emptyContainer}>
                        <Text style={[styles.emptyText, { color: textColor }]}>
                            {t("chat.noMessages")}
                        </Text>
                    </View>
                )}
                ListFooterComponent={() => (
                    isFetchingNextPage ? <ActivityIndicator size="small" color={textColor} style={{ marginVertical: 10 }} /> : null
                )}
                renderItem={({ item, index }) => {
                    // In inverted list [Newest, ..., Oldest], the item visually ABOVE (older) is at index + 1
                    const showDateHeader = shouldShowDateHeader(item, messages[index + 1]);
                    const dateHeader = showDateHeader ? formatDateHeader(item.createdAt) : null;
                    const isMyMessage = item.senderId === userData?.id;
                    const isSameSenderAsPrevious = messages[index + 1]?.senderId === item.senderId;
                    const isSameDayAsPrevious = messages[index + 1]
                        ? isSameDay(new Date(item.createdAt), new Date(messages[index + 1].createdAt))
                        : false;

                    return (
                        <View>
                            {dateHeader && (
                                <View style={styles.dateHeaderContainer}>
                                    <Text style={[styles.dateHeader, { color: textColor }]}>
                                        {dateHeader}
                                    </Text>
                                </View>
                            )}

                            <Pressable
                                onLongPress={() => {
                                    if (Platform.OS === "ios") {
                                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                    }
                                    setMessageSettings(item);
                                    messageRef.current?.present();
                                }}
                                style={[
                                    styles.messageContainer,
                                    {
                                        backgroundColor: isMyMessage ? userChatMessages : senderChatMessages,
                                        alignSelf: isMyMessage ? "flex-end" : "flex-start",
                                        marginTop: (isSameSenderAsPrevious && isSameDayAsPrevious) ? 1 : 6,
                                        borderTopLeftRadius: 16,
                                        borderTopRightRadius: 16,
                                        borderBottomLeftRadius: 16,
                                        borderBottomRightRadius: 16,
                                    },
                                ]}
                            >
                                <Text style={[styles.messageText, { color: textColor }]}>
                                    {item.content}
                                </Text>
                                <View style={styles.messageFooter}>
                                    <Text style={[styles.timestampInBubble, { color: textColor }]}>
                                        {formatTime(item.createdAt)}
                                    </Text>
                                    {renderStatusIcon(item as MessageWithStatus, isMyMessage)}
                                </View>
                            </Pressable>
                        </View>
                    );
                }}
            />

            {newMessageCount > 0 && (
                <Pressable
                    onPress={scrollToBottom}
                    style={[styles.newMessageButton, { backgroundColor: userChatMessages }]}
                >
                    <Text style={styles.newMessageText}>
                        {newMessageCount > 99 ? '99+' : newMessageCount}
                    </Text>
                    <Ionicons name="arrow-down" size={16} color="#fff" />
                </Pressable>
            )}

            <View
                style={[
                    styles.textInputContainer,
                    { backgroundColor: inputBackground, borderColor: borderColor },
                ]}
            >
                <TextInput
                    multiline
                    placeholder={t("chat.writeMessage")}
                    onChangeText={setMessage}
                    value={message}
                    style={[
                        styles.textInput,
                        {
                            color: textColor,
                            backgroundColor: inputBackground,
                            borderColor: borderColor,
                        },
                    ]}
                />

                {message.trim() !== "" && (
                    <Pressable
                        onPress={handleSendMessage}
                        disabled={sendMessageMutation.isPending || createConversationMutation.isPending}
                        style={{
                            display: "flex",
                            justifyContent: "center",
                            alignItems: "center",
                            borderRadius: 10,
                            backgroundColor: buttonBackground,
                            paddingLeft: 8,
                            paddingRight: 8,
                            height: 30,
                            opacity: (sendMessageMutation.isPending || createConversationMutation.isPending) ? 0.5 : 1,
                        }}
                    >
                        {(sendMessageMutation.isPending || createConversationMutation.isPending) ? (
                            <ActivityIndicator size="small" color={textColor} />
                        ) : (
                            <AntDesign name="arrow-up" size={18} color={textColor} />
                        )}
                    </Pressable>
                )}
            </View>
            <BottomSheetModal
                ref={messageRef}
                backdropComponent={renderBackdrop}
                index={0}
                enableDynamicSizing={true}
                backgroundStyle={{ backgroundColor: bottomSheetBackground }}
                enableContentPanningGesture={false}
                enablePanDownToClose={true}
                enableOverDrag={true}
                stackBehavior="push"
            >
                <BottomSheetView style={{ flex: 1 }}>
                    {
                        <SettingsContent
                            handleDismiss={handleDismissReport}
                            messageItem={messageSettings}
                            type={BottomSheetSettingsType.Message}
                        />
                    }
                </BottomSheetView>
            </BottomSheetModal>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    centered: {
        justifyContent: "center",
        alignItems: "center",
    },
    messageContainer: {
        maxWidth: "80%",
        paddingVertical: 8,
        paddingHorizontal: 12,
        paddingBottom: 6,
        borderRadius: 16,
    },
    messageText: {
        fontFamily: "sen-regular",
        fontSize: 15,
        lineHeight: 20,
        marginBottom: 4,
    },
    messageFooter: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "flex-end",
        gap: 4,
    },
    timestampInBubble: {
        fontSize: 10,
        opacity: 0.6,
        fontFamily: "sen-regular",
    },
    statusIcon: {
        marginLeft: 2,
    },
    dateHeaderContainer: {
        alignItems: "center",
        marginVertical: 10,
        marginBottom: 4,
    },
    dateHeader: {
        fontSize: 11,
        fontFamily: "sen-bold",
        opacity: 0.65,
        paddingHorizontal: 12,
        paddingVertical: 4,
        backgroundColor: "rgba(128, 128, 128, 0.12)",
        borderRadius: 10,
        overflow: "hidden",
    },
    textInput: {
        paddingRight: 16,
        fontSize: 15,
        fontFamily: "sen-regular",
        flex: 1,
        alignSelf: "center",
        paddingVertical: "auto",
    },
    textInputContainer: {
        marginBottom: 30,
        flexDirection: "row",
        marginTop: 10,
        marginHorizontal: 16,
        borderWidth: 1,
        borderRadius: 8,
        display: "flex",
        alignItems: "flex-end",
        paddingRight: 8,
        paddingLeft: 16,
        paddingBottom: 8,
        paddingTop: 8,
        maxHeight: 100,
        minHeight: 48,
    },
    newMessageButton: {
        position: "absolute",
        bottom: 100,
        alignSelf: "center",
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 18,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 3,
        elevation: 4,
    },
    newMessageText: {
        fontFamily: "sen-bold",
        fontSize: 14,
        color: "#fff",
    },
    emptyContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        paddingBottom: 50,
        transform: [{ scaleY: -1 }], // Fix for inverted FlatList
    },
    emptyText: {
        fontSize: 16,
        fontFamily: "sen-regular",
        opacity: 0.6,
    },
});
