import React, { memo } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import RandomGirl from "@/assets/images/randomGirl.png";
import { truncateName } from "@/utils/scripts/basicScripts";
import { FollowUserItemProps } from "@/utils/types";
import { useTranslation } from "react-i18next";

function FollowUserItem({
    user,
    showFollowButton = true,
    buttonLabel,
    following = false,
    colors
}: FollowUserItemProps & { colors: any }) {
    const { t } = useTranslation();
    const { textColor, buttonBg, backgroundColor, followBg } = colors;

    const handlePress = () => {
        // Navigate to other profile
        router.navigate({
            pathname: "/otherProfile",
            params: { id: user.id },
        });
    };

    const getButtonLabel = () => {
        if (buttonLabel) return buttonLabel;
        if (user.isFollowing === undefined) return t("unfollow");
        return user.isFollowing ? t("unfollow") : t("follow");
    };
    return (
        <Pressable
            style={[styles.container, { backgroundColor }]}
            onPress={handlePress}
            accessibilityRole="button"
            accessibilityLabel={`${user.username}, ${user.bio}`}
            accessibilityHint={t("accessibility.viewProfileHint") || "Navigates to user profile"}
        >
            <View style={styles.leftContent}>
                <Image
                    source={RandomGirl}
                    contentFit="cover"
                    style={styles.avatar}
                />
                <View style={styles.userInfo}>
                    <Text style={[styles.username, { color: textColor }]}>
                        {truncateName(user.username, 13)}
                    </Text>
                    <Text style={[styles.name, { color: textColor }]}>
                        {truncateName(user.bio, 13)}
                    </Text>
                </View>
            </View>

            {showFollowButton && (
                <Pressable
                    style={[styles.followButton, { backgroundColor: user.isFollowing || following ? buttonBg : followBg }]}
                    onPress={(e) => {
                        e.stopPropagation();
                        // Handle follow/unfollow action
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={getButtonLabel()}
                >
                    <Text style={[styles.followButtonText, { color: textColor }]}>
                        {getButtonLabel()}
                    </Text>
                </Pressable>
            )}
        </Pressable>
    );
}

const styles = StyleSheet.create({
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
        fontFamily: "IBMPlexSansSemiBold",
        fontSize: 16,
    },

    name: {
        fontFamily: "IBMPlexSansRegular",
        fontSize: 14,
        opacity: 0.7,
        marginTop: 2,
    },

    followButton: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 8,
        marginLeft: 12,
    },

    followButtonText: {
        fontFamily: "IBMPlexSansSemiBold",
        fontSize: 14,
        width: 90,
        textAlign: "center"
    },
});

export default memo(FollowUserItem);


