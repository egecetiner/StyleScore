import { useThemeColor } from "@/hooks/useThemeColor";
import { useTranslation } from "react-i18next";
import {
    StyleSheet,
    View,
    Text,
    TouchableOpacity,
    Platform,
    Dimensions,
    ActivityIndicator,
} from "react-native";
import { FlashList } from "@shopify/flash-list";
import { Image } from "expo-image";
import { router } from "expo-router";
import {
    BottomSheetBackdrop,
    BottomSheetModal,
    BottomSheetView,
} from "@gorhom/bottom-sheet";
import SettingsContent from "@/components/Polls/BottomSheetContents/SettingsContent";
import { useCallback, useRef, useMemo, useState, useEffect } from "react";
import * as Haptics from "expo-haptics";
import { routerPathnames } from "@/utils/constants/routes";
import { BottomSheetSettingsType } from "@/utils/types";
import { Ionicons } from "@expo/vector-icons";
import { useConversations, getAllConversations, useInvalidateChat, useMuteConversation } from "@/api/queries/useChatQueries";
import { Conversation, deleteConversation } from "@/api/client";
import BlankProfile from "@/assets/images/blank-profile.webp";
import { useBlockStatus } from "@/api/queries/useBlockQueries";
import { setChatScreenState } from "@/utils/chatScreenState";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

export default function ChatComponent() {
    const { t } = useTranslation();
    const backgroundColor = useThemeColor("background");
    const borderColor = useThemeColor("borderColor");
    const textColor = useThemeColor("text");
    const bottomSheetBackground = useThemeColor("bottomSheetBackground");
    const chatRef = useRef<BottomSheetModal>(null);
    const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
    const [selectedPartnerId, setSelectedPartnerId] = useState<string | null>(null);
    const [selectedIsMuted, setSelectedIsMuted] = useState<boolean>(false);

    const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } = useConversations();
    const conversations = useMemo(() => getAllConversations(data), [data]);
    const { invalidateConversations, invalidateUnreadCount } = useInvalidateChat();
    const { mutate: muteConversation } = useMuteConversation();
    const { data: isPartnerBlocked } = useBlockStatus(selectedPartnerId || undefined);

    // Refresh conversations and unread count when entering chat list
    // Also mark screen state for push notification suppression
    useEffect(() => {
        setChatScreenState({ screen: 'chats' });
        invalidateConversations();
        invalidateUnreadCount();
        return () => setChatScreenState(null);
    }, []);


    const handleDismissReport = () => {
        chatRef.current?.dismiss();
        setSelectedConversationId(null);
        setSelectedPartnerId(null);
        setSelectedIsMuted(false);
    };

    const handleDeleteConversation = async (id: string) => {
        try {
            await deleteConversation(id);
            invalidateConversations();
            handleDismissReport();
        } catch (error) {
            console.error("Failed to delete conversation", error);
        }
    };

    const handleMuteConversation = async (muted: boolean) => {
        if (!selectedConversationId) return;
        muteConversation({ conversationId: selectedConversationId, muted }, {
            onSuccess: () => {
                handleDismissReport();
            }
        });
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

    const getTimeAgo = (timestamp: string) => {
        const now = new Date();
        const messageTime = new Date(timestamp);
        const diffInMs = now.getTime() - messageTime.getTime();
        const diffInMins = Math.floor(diffInMs / 60000);
        const diffInHours = Math.floor(diffInMs / 3600000);
        const diffInDays = Math.floor(diffInMs / 86400000);

        if (diffInMins < 1) return t("chat.now");
        if (diffInMins < 60) return t("chat.minutesAgo", { count: diffInMins });
        if (diffInHours < 24) return t("chat.hoursAgo", { count: diffInHours });
        if (diffInDays < 7) return t("chat.daysAgo", { count: diffInDays });
        return messageTime.toLocaleDateString();
    };

    const getInitials = (name: string) => {
        const names = name.split(" ");
        if (names.length >= 2) {
            return (names[0][0] + names[1][0]).toUpperCase();
        }
        return name.substring(0, 2).toUpperCase();
    };

    const renderItem = ({ item }: { item: Conversation }) => {
        const initials = getInitials(item.otherUser.username);
        const isRead = item.unreadCount === 0;
        const isMuted = item.isMuted;

        return (
            <TouchableOpacity
                onLongPress={() => {
                    if (Platform.OS === "ios") {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    }
                    setSelectedConversationId(item.id);
                    setSelectedPartnerId(item.otherUser.id);
                    setSelectedIsMuted(!!item.isMuted);
                    chatRef.current?.present();
                }}
                onPress={() => {
                    router.navigate({
                        pathname: routerPathnames.messages,
                        params: {
                            conversationId: item.id,
                            username: item.otherUser.username,
                            userId: item.otherUser.id,
                            avatarUrl: item.otherUser.avatarUrl || "",
                        },
                    });
                }}
                style={[
                    styles.itemContainer,
                    !isRead && { backgroundColor: backgroundColor },
                ]}
            >
                {/* Avatar on the left */}
                <View style={[styles.avatarContainer, { backgroundColor: borderColor }]}>
                    {item.otherUser.avatarUrl ? (
                        <Image
                            source={{ uri: item.otherUser.avatarUrl }}
                            style={styles.avatarImage}
                            contentFit="cover"
                        />
                    ) : (
                        <Image
                            source={BlankProfile}
                            style={styles.avatarImage}
                            contentFit="cover"
                        />
                    )}
                </View>

                {/* Content in the middle */}
                <View style={styles.contentContainer}>
                    {/* Username and timestamp on top */}
                    <View style={styles.topRow}>
                        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
                            <Text
                                style={[
                                    styles.username,
                                    {
                                        color: textColor,
                                        fontFamily: isRead ? "sen-regular" : "sen-bold"
                                    },
                                ]}
                                numberOfLines={1}
                            >
                                {item.otherUser.username}
                            </Text>
                            {isMuted && (
                                <View style={{ marginLeft: 4, opacity: 0.6 }}>
                                    <Ionicons name={"notifications-off"} size={14} color={textColor} />
                                </View>
                            )}
                        </View>
                        <Text
                            style={[
                                styles.timestamp,
                                {
                                    color: textColor,
                                    opacity: 0.6,
                                    fontFamily: isRead ? "sen-regular" : "sen-bold"
                                },
                            ]}
                        >
                            {getTimeAgo(item.lastMessageAt)}
                        </Text>
                    </View>

                    {/* Last message at the bottom */}
                    <View style={styles.bottomRow}>
                        <Text
                            style={[
                                styles.lastMessage,
                                {
                                    color: textColor,
                                    fontFamily: isRead ? "sen-regular" : "sen-bold",
                                    opacity: isRead ? 0.7 : 1
                                },
                            ]}
                            numberOfLines={1}
                            ellipsizeMode="tail"
                        >
                            {item.lastMessage || t("chat.noMessages")}
                        </Text>
                        {!isRead && (
                            <View style={styles.unreadBadge}>
                                <View style={styles.unreadDot} />
                            </View>
                        )}
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    const handleEndReached = useCallback(() => {
        if (hasNextPage && !isFetchingNextPage) {
            fetchNextPage();
        }
    }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

    const flashListRef = useRef<any>(null);
    const previousConversationsLengthRef = useRef(conversations.length);

    // Scroll to top when a new conversation is added
    useEffect(() => {
        if (conversations.length > previousConversationsLengthRef.current) {
            flashListRef.current?.scrollToOffset({ offset: 0, animated: true });
        }
        previousConversationsLengthRef.current = conversations.length;
    }, [conversations.length]);


    if (isLoading) {
        return (
            <View style={[styles.container, styles.centered, { backgroundColor }]}>
                <ActivityIndicator size="large" color={textColor} />
            </View>
        );
    }

    return (
        <View style={[styles.container, { backgroundColor }]}>
            {/* @ts-ignore */}
            <FlashList
                ref={flashListRef as any}
                ItemSeparatorComponent={() => (
                    <View style={[styles.divider, { backgroundColor: borderColor }]} />
                )}
                data={conversations}
                contentContainerStyle={styles.contentContainer}
                renderItem={renderItem}
                estimatedItemSize={76}
                drawDistance={400}
                estimatedListSize={{
                    height: SCREEN_HEIGHT,
                    width: SCREEN_WIDTH
                }}
                keyExtractor={(item) => item.id}
                onEndReached={handleEndReached}
                onEndReachedThreshold={0.5}
                ListFooterComponent={() => (
                    conversations.length > 0 ?
                        <View style={[styles.footer, { backgroundColor: borderColor }]}>
                            {isFetchingNextPage && <ActivityIndicator size="small" color={textColor} />}
                        </View> : null
                )}
                ListEmptyComponent={() => (
                    <View style={styles.emptyContainer}>
                        <Text style={[styles.emptyText, { color: textColor }]}>
                            {t("chat.noConversations")}
                        </Text>
                    </View>
                )}
            />
            <BottomSheetModal
                ref={chatRef}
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
                            type={BottomSheetSettingsType.Chat}
                            conversationId={selectedConversationId || undefined}
                            chatPartnerId={selectedPartnerId || undefined}
                            isBlocked={isPartnerBlocked}
                            chatPartnerId={selectedPartnerId || undefined}
                            isBlocked={isPartnerBlocked}
                            onDelete={handleDeleteConversation}
                            isMuted={selectedIsMuted}
                            onMute={handleMuteConversation}
                        />
                    }
                </BottomSheetView>
            </BottomSheetModal>
        </View>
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
    divider: {
        height: 1,
        width: "100%",
        marginLeft: 72, // Align with content, accounting for avatar
    },
    footer: {
        height: 1,
        width: "100%",
    },
    itemContainer: {
        flexDirection: "row",
        paddingHorizontal: 16,
        paddingVertical: 12,
        alignItems: "flex-start",
    },
    avatarContainer: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: "center",
        alignItems: "center",
        marginRight: 12,
        position: "relative",
        overflow: "hidden",
    },
    avatarText: {
        fontSize: 16,
        fontFamily: "sen-bold",
    },
    avatarImage: {
        width: 48,
        height: 48,
        borderRadius: 24,
    },
    topRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 4,
    },
    username: {
        fontSize: 16,
    },
    timestamp: {
        fontSize: 12,
        marginLeft: 8,
    },
    bottomRow: {
        flexDirection: "row",
        alignItems: "flex-start",
        justifyContent: "space-between",
    },
    lastMessage: {
        fontSize: 14,
        flex: 1,
        lineHeight: 20,
    },
    unreadBadge: {
        marginLeft: 8,
        justifyContent: "center",
        alignItems: "center",
    },
    unreadDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: "#E4B362", // Golden color matching app theme
    },
    emptyContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        height: SCREEN_HEIGHT * 0.7, // Ensure it takes up vertical space to center
    },
    emptyText: {
        fontSize: 16,
        fontFamily: "sen-regular",
        opacity: 0.6,
    },
    contentContainer: {
        flexGrow: 1,
    },
});
