import { View, Text, StyleSheet, Pressable, ActivityIndicator } from "react-native";
import { Image } from "expo-image";
import { useTranslation } from "react-i18next";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useBlockedUsers, useUnblockUser, useBlockUser } from "@/api/queries/useBlockQueries";
import { useState, useCallback } from "react";
import { BottomSheetFlatList, BottomSheetView } from "@gorhom/bottom-sheet";
import BlankProfile from "@/assets/images/blank-profile.webp";
import { truncateName } from "@/utils/scripts/basicScripts";
import { router } from "expo-router";
import { routerPathnames } from "@/utils/constants/routes";
import { optimizeAvatarUrl } from "@/utils/optimizeImageUrl";

interface BlockedUser {
    id: string;
    username: string;
    avatarUrl: string | null;
    bio?: string | null;
    blockedAt: string;
}

interface Props {
    handleDismiss?: () => void;
}

export default function BlockedUsersContent({ handleDismiss }: Props) {
    const { t } = useTranslation();
    const textColor = useThemeColor("text");
    const background = useThemeColor("bottomSheetBackground");
    const buttonBg = useThemeColor("buttonDisabledBackground");
    const followBg = useThemeColor("rateColor");
    const borderColor = useThemeColor("borderColor");

    const { data: blockedUsers, isLoading } = useBlockedUsers();
    const unblockMutation = useUnblockUser();
    const blockMutation = useBlockUser();

    // Track users that have been toggled (unblocked -> can block again)
    const [toggledUsers, setToggledUsers] = useState<Set<string>>(new Set());

    const handleToggleBlock = useCallback((userId: string, isCurrentlyBlocked: boolean) => {
        if (isCurrentlyBlocked) {
            // Unblock the user
            unblockMutation.mutate(userId, {
                onSuccess: () => {
                    setToggledUsers(prev => new Set(prev).add(userId));
                },
            });
        } else {
            // Block the user again
            blockMutation.mutate(userId, {
                onSuccess: () => {
                    setToggledUsers(prev => {
                        const newSet = new Set(prev);
                        newSet.delete(userId);
                        return newSet;
                    });
                },
            });
        }
    }, [unblockMutation, blockMutation]);

    const renderItem = useCallback(({ item }: { item: BlockedUser }) => {
        const isUnblocked = toggledUsers.has(item.id);
        const isPending = unblockMutation.isPending || blockMutation.isPending;

        const optimizedAvatarUrl = optimizeAvatarUrl(item.avatarUrl);
        const avatarSource = optimizedAvatarUrl
            ? { uri: optimizedAvatarUrl }
            : BlankProfile;

        return (
            <View style={[styles.container, { backgroundColor: background }]}>
                <Pressable
                    style={styles.leftContent}
                    onPress={() => {
                        handleDismiss?.();
                        router.push({
                            pathname: routerPathnames.otherProfile,
                            params: { id: item.id },
                        });
                    }}
                >
                    <Image
                        source={avatarSource}
                        contentFit="cover"
                        style={styles.avatar}
                    />
                    <View style={styles.userInfo}>
                        <Text style={[styles.username, { color: textColor }]}>
                            {truncateName(item.username, 13)}
                        </Text>
                        {item.bio && (
                            <Text style={[styles.bio, { color: textColor }]}>
                                {truncateName(item.bio, 20)}
                            </Text>
                        )}
                    </View>
                </Pressable>

                <Pressable
                    style={[
                        styles.actionButton,
                        { backgroundColor: isUnblocked ? followBg : buttonBg }
                    ]}
                    onPress={() => handleToggleBlock(item.id, !isUnblocked)}
                    disabled={isPending}
                >
                    {isPending ? (
                        <ActivityIndicator size="small" color={textColor} />
                    ) : (
                        <Text style={[styles.actionButtonText, { color: textColor }]}>
                            {isUnblocked ? t("block") : t("unblock")}
                        </Text>
                    )}
                </Pressable>
            </View>
        );
    }, [toggledUsers, textColor, background, buttonBg, followBg, handleToggleBlock, unblockMutation.isPending, blockMutation.isPending, t]);

    const ListEmptyComponent = useCallback(() => (
        <View style={styles.emptyContainer}>
            <Text style={[styles.emptyText, { color: textColor }]}>
                {t("noBlockedUsers")}
            </Text>
        </View>
    ), [textColor, t]);

    if (isLoading) {
        return (
            <BottomSheetView style={styles.mainContainer}>
                <View style={[styles.headerContainer, { borderColor }]}>
                    <Text style={[styles.headerText, { color: textColor }]}>
                        {t("blockedUsers")}
                    </Text>
                </View>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={textColor} />
                </View>
            </BottomSheetView>
        );
    }

    return (
        <BottomSheetView style={styles.mainContainer}>
            <View style={[styles.headerContainer, { borderColor }]}>
                <Text style={[styles.headerText, { color: textColor }]}>
                    {t("blockedUsers")}
                </Text>
            </View>
            <BottomSheetFlatList
                data={blockedUsers || []}
                keyExtractor={(item: BlockedUser) => item.id}
                renderItem={renderItem}
                ListEmptyComponent={ListEmptyComponent}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
            />
        </BottomSheetView>
    );
}

const styles = StyleSheet.create({
    mainContainer: {
        flex: 1,
        minHeight: 300,
    },
    headerText: {
        textAlign: "center",
        fontFamily: "sen-bold",
        fontSize: 20,
    },
    headerContainer: {
        marginTop: 10,
        paddingHorizontal: 24,
        paddingBottom: 15,
        borderBottomWidth: 1,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        minHeight: 200,
    },
    listContent: {
        paddingBottom: 60,
    },
    container: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 12,
        paddingHorizontal: 16,
    },
    leftContent: {
        flexDirection: "row",
        alignItems: "center",
        flex: 1,
    },
    avatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
    },
    userInfo: {
        marginLeft: 12,
        flex: 1,
    },
    username: {
        fontFamily: "ibmplexsans-semibold",
        fontSize: 16,
    },
    bio: {
        fontFamily: "ibmplexsans-regular",
        fontSize: 14,
        opacity: 0.7,
        marginTop: 2,
    },
    actionButton: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 8,
        marginLeft: 12,
        minWidth: 100,
        alignItems: "center",
        justifyContent: "center",
    },
    actionButtonText: {
        fontFamily: "ibmplexsans-semibold",
        fontSize: 14,
        textAlign: "center",
    },
    emptyContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        paddingVertical: 40,
    },
    emptyText: {
        fontSize: 16,
        fontFamily: "ibmplexsans-regular",
        textAlign: "center",
        opacity: 0.6,
        marginBottom: 20,
    },
});
