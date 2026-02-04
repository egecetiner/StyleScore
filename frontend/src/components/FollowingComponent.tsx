import React, { useEffect } from "react";
import { View, StyleSheet, Dimensions, ActivityIndicator, Text } from "react-native";
import { FlashList } from "@shopify/flash-list";
import { useLocalSearchParams, Stack } from "expo-router";

import { useThemeColor } from "@/hooks/useThemeColor";
import FollowUserItem from "@/components/Profiles/FollowUserItem";
import { useFollowing, getAllUsersFromInfiniteData, FollowUser, useInvalidateFollows } from "@/api/queries/useFollowQueries";
import { useTranslation } from "react-i18next";
import DetailsHeader from "@/components/Headers/DetailsHeader";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

export default function FollowingComponent() {
    const { t } = useTranslation();
    const { userId } = useLocalSearchParams<{ userId: string }>();

    const backgroundColor = useThemeColor("background");
    const textColor = useThemeColor("text");
    const buttonBg = useThemeColor("buttonDisabledBackground");
    const followBg = useThemeColor("rateColor");

    const {
        data,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
        isLoading,
        isError,
    } = useFollowing(userId);

    const following = getAllUsersFromInfiniteData(data);
    const { refetchUserProfile } = useInvalidateFollows();

    // Refresh user profile when entering list (handles deleted user scenario)
    useEffect(() => {
        if (userId) {
            refetchUserProfile(userId);
        }
    }, [userId]);

    const colors = React.useMemo(() => ({
        textColor,
        buttonBg,
        backgroundColor,
        followBg
    }), [textColor, buttonBg, backgroundColor, followBg]);

    const renderItem = React.useCallback(({ item }: { item: FollowUser }) => (
        <FollowUserItem
            user={item}
            showFollowButton={true}
            following={true}
            colors={colors}
        />
    ), [colors]);

    const handleEndReached = () => {
        if (hasNextPage && !isFetchingNextPage) {
            fetchNextPage();
        }
    };

    const renderFooter = () => {
        if (!isFetchingNextPage) return null;
        return (
            <View style={styles.footer}>
                <ActivityIndicator size="small" color={textColor} />
            </View>
        );
    };

    if (isLoading) {
        return (
            <View style={[styles.container, styles.centered, { backgroundColor }]}>
                <ActivityIndicator size="large" color={textColor} />
            </View>
        );
    }

    if (isError) {
        return (
            <View style={[styles.container, styles.centered, { backgroundColor }]}>
                <Text style={{ color: textColor }}>{t("error.generic")}</Text>
            </View>
        );
    }

    if (following.length === 0) {
        return (
            <View style={[styles.container, styles.centered, { backgroundColor }]}>
                <Text style={{ color: textColor, opacity: 0.6 }}>{t("profilePage.noFollowing")}</Text>
            </View>
        );
    }

    return (
        <View style={[styles.container, { backgroundColor }]}>
            <Stack.Screen
                options={{
                    header: () => <DetailsHeader title={t("detailsFollowing")} />,
                }}
            />
            <FlashList
                data={following}
                keyExtractor={(item) => item.id.toString()}
                renderItem={renderItem}
                contentContainerStyle={styles.listContent}
                estimatedItemSize={70}
                drawDistance={400}
                estimatedListSize={{
                    height: SCREEN_HEIGHT,
                    width: SCREEN_WIDTH
                }}
                onEndReached={handleEndReached}
                onEndReachedThreshold={0.5}
                ListFooterComponent={renderFooter}
            />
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

    listContent: {
        paddingVertical: 8,
    },

    footer: {
        paddingVertical: 16,
        alignItems: "center",
    },
});
