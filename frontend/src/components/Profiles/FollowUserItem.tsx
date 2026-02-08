import React, { memo, useState, useEffect } from "react";
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import BlankProfile from "@/assets/images/blank-profile.webp";
import { truncateName } from "@/utils/scripts/basicScripts";
import { useTranslation } from "react-i18next";
import { useFollowUser, useUnfollowUser } from "@/api/queries/useFollowQueries";
import { useAuthContext } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { useInvalidateFeed } from "@/api/queries/useFeedQueries";
import { routerPathnames } from "@/utils/constants/routes";

interface FollowUserItemProps {
    user: {
        id: string;
        username: string;
        avatarUrl?: string | null;
        bio?: string | null;
        isFollowing?: boolean;
    };
    showFollowButton?: boolean;
    buttonLabel?: string;
    following?: boolean;
    colors: {
        textColor: string;
        buttonBg: string;
        backgroundColor: string;
        followBg: string;
    };
}

function FollowUserItem({
    user,
    showFollowButton = true,
    buttonLabel,
    following = false,
    colors
}: FollowUserItemProps) {
    const { t } = useTranslation();
    const { user: currentUser, userData } = useAuthContext();
    const { showToast } = useToast();
    const { invalidateDiscoverFeed } = useInvalidateFeed();
    const { textColor, buttonBg, backgroundColor, followBg } = colors;

    const followMutation = useFollowUser();
    const unfollowMutation = useUnfollowUser();

    // Use local optimistic state for better UX
    const [isFollowing, setIsFollowing] = useState(user.isFollowing ?? following);
    const isLoading = followMutation.isPending || unfollowMutation.isPending;

    // Sync local state with prop changes (when cache is invalidated and new data arrives)
    useEffect(() => {
        setIsFollowing(user.isFollowing ?? following);
    }, [user.isFollowing, following, user.id]);

    const isSelf = currentUser?.uid === user.id;
    const shouldShowFollowButton = showFollowButton && !isSelf;

    const effectiveAvatarUrl = isSelf ? userData?.avatarUrl : user.avatarUrl;
    const avatarSource = effectiveAvatarUrl
        ? { uri: effectiveAvatarUrl }
        : BlankProfile;

    const handlePress = () => {
        // If navigating to self, replace to profile tab instead of otherProfile
        if (isSelf) {
            router.replace(routerPathnames.profile);
            return;
        }
        router.navigate({
            pathname: "/otherProfile",
            params: { id: user.id },
        });
    };

    const handleFollowPress = () => {
        if (isLoading) return;

        // Optimistic update
        const newFollowState = !isFollowing;
        setIsFollowing(newFollowState);

        const handleError = () => {
            // Revert optimistic update
            setIsFollowing(!newFollowState);
            // Show toast and navigate to home - user may be deleted or has blocked us
            showToast(t("profileNotFound"), { variant: "error" });
            invalidateDiscoverFeed();
            router.replace(routerPathnames.home);
        };

        if (newFollowState) {
            followMutation.mutate(user.id, {
                onError: handleError,
            });
        } else {
            unfollowMutation.mutate(user.id, {
                onError: handleError,
            });
        }
    };

    const getButtonLabel = () => {
        if (buttonLabel) return buttonLabel;
        return isFollowing ? t("unfollow") : t("follow");
    };

    return (
        <Pressable
            style={[styles.container, { backgroundColor }]}
            onPress={handlePress}
        >
            <View style={styles.leftContent}>
                <Image
                    source={avatarSource}
                    contentFit="cover"
                    style={styles.avatar}
                />
                <View style={styles.userInfo}>
                    <Text style={[styles.username, { color: textColor }]}>
                        {truncateName(user.username, 13)}
                    </Text>
                    {user.bio && (
                        <Text style={[styles.name, { color: textColor }]}>
                            {truncateName(user.bio, 13)}
                        </Text>
                    )}
                </View>
            </View>

            {shouldShowFollowButton && (
                <Pressable
                    style={[styles.followButton, { backgroundColor: isFollowing ? buttonBg : followBg }]}
                    onPress={(e) => {
                        e.stopPropagation();
                        handleFollowPress();
                    }}
                    disabled={isLoading}
                >
                    {isLoading ? (
                        <ActivityIndicator size="small" color={textColor} />
                    ) : (
                        <Text style={[styles.followButtonText, { color: textColor }]}>
                            {getButtonLabel()}
                        </Text>
                    )}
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
        fontFamily: "ibmplexsans-semibold",
        fontSize: 16,
    },

    name: {
        fontFamily: "ibmplexsans-regular",
        fontSize: 14,
        opacity: 0.7,
        marginTop: 2,
    },

    followButton: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 8,
        marginLeft: 12,
        minWidth: 100,
        alignItems: "center",
        justifyContent: "center",
    },

    followButtonText: {
        fontFamily: "ibmplexsans-semibold",
        fontSize: 14,
        textAlign: "center",
    },
});

export default memo(FollowUserItem);
