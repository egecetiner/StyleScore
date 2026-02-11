import React, { useCallback, useMemo } from "react";
import {
    View,
    Text,
    FlatList,
    TouchableOpacity,
    StyleSheet,
    ActivityIndicator,
    Platform,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { Ionicons } from "@expo/vector-icons";
import { useThemeColor } from "@/hooks/useThemeColor";
import {
    useNotifications,
    useMarkNotificationRead,
    useMarkAllNotificationsRead,
} from "@/api/queries/useNotificationQueries";
import { NotificationItem } from "@/api/client";
import DetailsHeader from "@/components/Headers/DetailsHeader";

const getNotificationIcon = (type: string): keyof typeof Ionicons.glyphMap => {
    switch (type) {
        case "NEW_FOLLOWER":
        case "FIRST_FOLLOWER":
        case "FOLLOWER_MILESTONE":
            return "person-add-outline";
        case "NEW_VOTE":
        case "FIRST_VOTE":
        case "VOTE_MILESTONE":
            return "thumbs-up-outline";
        case "NEW_COMMENT":
        case "FIRST_COMMENT":
        case "COMMENT_MILESTONE":
            return "chatbubble-outline";
        case "VIP_COMMENT":
            return "star-outline";
        case "COMMENT_LIKE_MILESTONE":
            return "heart-outline";
        case "BADGE_EARNED":
            return "trophy-outline";
        case "COMPETITION_READY":
            return "flame-outline";
        case "NEW_MESSAGE":
            return "mail-outline";
        default:
            return "notifications-outline";
    }
};

export default function NotificationsScreen() {
    const { t } = useTranslation();
    const textColor = useThemeColor("text");
    const background = useThemeColor("background");
    const borderColor = useThemeColor("borderColor");
    const inputBackground = useThemeColor("inputBackground");
    const insets = useSafeAreaInsets();

    const {
        data,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
        isLoading,
    } = useNotifications();

    const markReadMutation = useMarkNotificationRead();
    const markAllReadMutation = useMarkAllNotificationsRead();

    // Backend does the filtering now, so no need to filter on frontend
    const notifications = useMemo(
        () => data?.pages.flatMap((page) => page.data) ?? [],
        [data]
    );

    const unreadCount = data?.pages[0]?.unreadCount ?? 0;

    const getTimeAgo = useCallback(
        (timestamp: string) => {
            const now = new Date();
            const time = new Date(timestamp);
            const diffMs = now.getTime() - time.getTime();
            const diffMins = Math.floor(diffMs / 60000);
            const diffHours = Math.floor(diffMs / 3600000);
            const diffDays = Math.floor(diffMs / 86400000);

            if (diffMins < 1) return t("chat.now");
            if (diffMins < 60) return t("chat.minutesAgo", { count: diffMins });
            if (diffHours < 24) return t("chat.hoursAgo", { count: diffHours });
            if (diffDays < 7) return t("chat.daysAgo", { count: diffDays });
            return time.toLocaleDateString();
        },
        [t]
    );

    const handleNotificationPress = useCallback(
        (item: NotificationItem) => {
            if (!item.isRead) {
                markReadMutation.mutate(item.id);
            }
        },
        [markReadMutation]
    );

    const handleMarkAllRead = useCallback(() => {
        markAllReadMutation.mutate();
    }, [markAllReadMutation]);

    const renderItem = useCallback(
        ({ item }: { item: NotificationItem }) => (
            <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => handleNotificationPress(item)}
                style={[
                    styles.notificationItem,
                    { borderBottomColor: borderColor },
                    !item.isRead && { backgroundColor: inputBackground },
                ]}
            >
                <View
                    style={[
                        styles.iconContainer,
                        { backgroundColor: item.isRead ? borderColor : "#E74C4C20" },
                    ]}
                >
                    <Ionicons
                        name={getNotificationIcon(item.type)}
                        size={20}
                        color={item.isRead ? textColor : "#E74C4C"}
                    />
                </View>
                <View style={styles.contentContainer}>
                    <Text
                        style={[
                            styles.notificationTitle,
                            { color: textColor },
                            !item.isRead && { fontFamily: "ibmplexsans-semibold" },
                        ]}
                        numberOfLines={1}
                    >
                        {item.title}
                    </Text>
                    <Text
                        style={[styles.notificationBody, { color: textColor, opacity: 0.7 }]}
                        numberOfLines={2}
                    >
                        {item.body}
                    </Text>
                </View>
                <Text style={[styles.timeText, { color: textColor, opacity: 0.5 }]}>
                    {getTimeAgo(item.createdAt)}
                </Text>
            </TouchableOpacity>
        ),
        [handleNotificationPress, textColor, borderColor, inputBackground, getTimeAgo]
    );

    const renderFooter = useCallback(() => {
        if (!isFetchingNextPage) return null;
        return (
            <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color={textColor} />
            </View>
        );
    }, [isFetchingNextPage, textColor]);

    const renderEmpty = useCallback(() => {
        if (isLoading) return null;
        return (
            <View style={styles.emptyContainer}>
                <Ionicons name="notifications-off-outline" size={48} color={textColor} style={{ opacity: 0.4 }} />
                <Text style={[styles.emptyText, { color: textColor, opacity: 0.5 }]}>
                    {t("notifications.empty")}
                </Text>
            </View>
        );
    }, [isLoading, textColor, t]);

    return (
        <View style={[styles.container, { backgroundColor: background }]}>
            <DetailsHeader
                title={t("notifications.title")}
                rightComponent={
                    unreadCount > 0 ? (
                        <TouchableOpacity
                            onPress={handleMarkAllRead}
                            disabled={markAllReadMutation.isPending}
                            style={{ padding: 4 }}
                        >
                            {markAllReadMutation.isPending ? (
                                <ActivityIndicator size="small" color={textColor} />
                            ) : (
                                <Text style={{ color: textColor, fontFamily: 'ibmplexsans-medium', fontSize: 12 }}>
                                    {t("notifications.markAllRead")}
                                </Text>
                            )}
                        </TouchableOpacity>
                    ) : null
                }
            />

            {isLoading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={textColor} />
                </View>
            ) : (
                <FlatList
                    data={notifications}
                    keyExtractor={(item) => item.id}
                    renderItem={renderItem}
                    ListFooterComponent={renderFooter}
                    ListEmptyComponent={renderEmpty}
                    onEndReached={() => {
                        if (hasNextPage && !isFetchingNextPage) {
                            fetchNextPage();
                        }
                    }}
                    onEndReachedThreshold={0.3}
                    contentContainerStyle={notifications.length === 0 ? styles.emptyListContainer : undefined}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    notificationItem: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    iconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: "center",
        alignItems: "center",
        marginRight: 12,
    },
    contentContainer: {
        flex: 1,
        marginRight: 8,
    },
    notificationTitle: {
        fontSize: 14,
        fontFamily: "ibmplexsans-medium",
        marginBottom: 2,
    },
    notificationBody: {
        fontSize: 13,
        fontFamily: "ibmplexsans-regular",
        lineHeight: 18,
    },
    timeText: {
        fontSize: 12,
        fontFamily: "ibmplexsans-regular",
        minWidth: 30,
        textAlign: "right",
    },
    footerLoader: {
        paddingVertical: 20,
        alignItems: "center",
    },
    emptyContainer: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
        minHeight: 300,
    },
    emptyListContainer: {
        flexGrow: 1,
        justifyContent: 'center',
    },
    emptyText: {
        fontSize: 16,
        fontFamily: "ibmplexsans-regular",
        textAlign: "center",
    },
    loadingContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
});
