import { View, StyleSheet, ActivityIndicator } from "react-native";
import { useState, useEffect } from "react";
import { Image } from "expo-image";
import { router } from "expo-router";
import { routerPathnames } from "@/utils/constants/routes";

import BlankProfile from "@/assets/images/blank-profile.png";
import { useThemeColor } from "@/hooks/useThemeColor";
import { BottomSheetType } from "@/utils/types";
import ProfileStats from "../ProfileStats";
import ProfileActionButton from "../ProfileActionButton";
import { useTranslation } from "react-i18next";
import { UserProfile } from "@/api/client";
import { useFollowUser, useUnfollowUser } from "@/api/queries/useFollowQueries";
import { useUnblockUser } from "@/api/queries/useBlockQueries";
import { useCreateConversation } from "@/api/queries/useChatQueries";
import { useToast } from "@/context/ToastContext";
import { useInvalidateFeed } from "@/api/queries/useFeedQueries";

interface Props {
  openSheet: (type: BottomSheetType) => void;
  userId?: string;
  user?: UserProfile | null;
  isBlocked?: boolean;
}

export default function OtherProfileRow({ openSheet, userId, user, isBlocked }: Props) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { invalidateDiscoverFeed } = useInvalidateFeed();

  const textColor = useThemeColor("text");
  const buttonBg = useThemeColor("buttonDisabledBackground");
  const followBg = useThemeColor("rateColor");

  const followMutation = useFollowUser();
  const unfollowMutation = useUnfollowUser();
  const unblockMutation = useUnblockUser();

  const createConversation = useCreateConversation();
  const [isMessageLoading, setIsMessageLoading] = useState(false);

  // Use local optimistic state for better UX
  const [optimisticIsFollowing, setOptimisticIsFollowing] = useState(user?.isFollowing ?? false);
  const isLoading = followMutation.isPending || unfollowMutation.isPending;

  // Sync local state if prop changes (e.g. on mount or re-fetch)
  useEffect(() => {
    setOptimisticIsFollowing(user?.isFollowing ?? false);
  }, [user?.isFollowing]);

  const handleFollowPress = () => {
    if (!userId || isLoading) return;

    // Optimistic update
    const newFollowState = !optimisticIsFollowing;
    setOptimisticIsFollowing(newFollowState);

    const handleError = () => {
      // Revert optimistic update
      setOptimisticIsFollowing(!newFollowState);
      // Show toast and navigate to home - user may be deleted or has blocked us
      showToast(t("profileNotFound"), { variant: "error" });
      invalidateDiscoverFeed();
      router.replace(routerPathnames.home);
    };

    if (optimisticIsFollowing) {
      unfollowMutation.mutate(userId, {
        onError: handleError,
      });
    } else {
      followMutation.mutate(userId, {
        onError: handleError,
      });
    }
  };

  const handleUnblock = () => {
    if (!userId || unblockMutation.isPending) return;
    unblockMutation.mutate(userId);
  };

  const handleMessagePress = async () => {
    if (!userId || isMessageLoading) return;

    setIsMessageLoading(true);
    try {
      // 1. Get or create conversation (to get the ID)
      const conversation = await createConversation.mutateAsync(userId);

      // 2. Always navigate to chat
      router.navigate({
        pathname: routerPathnames.messages,
        params: {
          conversationId: conversation.id,
          username: user?.username || "",
          userId: userId
        }
      });
    } catch (error) {
      console.error("Error handling message press:", error);
      // Fallback to opening the sheet in case of error (e.g. network issue)
    } finally {
      setIsMessageLoading(false);
    }
  };

  return (
    <View style={styles.profileRow}>
      <Image
        source={user?.avatarUrl ? { uri: user.avatarUrl } : BlankProfile}
        contentFit="cover"
        style={styles.avatar}
      />

      <View style={styles.profileContent}>
        <ProfileStats
          textColor={textColor}
          stats={[
            { value: user?.pollsCount || 0, label: t("profilePage.stats.polls") },
            {
              value: user?.followersCount || 0,
              label: t("profilePage.stats.followers"),
              onPress: () => router.navigate({
                pathname: routerPathnames.followers,
                params: { userId }
              })
            },
            {
              value: user?.followingCount || 0,
              label: t("profilePage.stats.following"),
              onPress: () => router.navigate({
                pathname: routerPathnames.following,
                params: { userId }
              })
            },
          ]}
        />

        <View style={styles.actionRow}>
          {isBlocked ? (
            <ProfileActionButton
              label={t("unblock")}
              backgroundColor={buttonBg}
              onPress={handleUnblock}
              flex
              containerStyle={{ marginTop: 0 }}
              disabled={unblockMutation.isPending}
              icon={unblockMutation.isPending ? <ActivityIndicator size="small" color={textColor} /> : undefined}
            />
          ) : (
            <>
              <ProfileActionButton
                label={optimisticIsFollowing ? t("profilePage.actions.unfollow") : t("profilePage.actions.follow")}
                backgroundColor={optimisticIsFollowing ? buttonBg : followBg}
                onPress={handleFollowPress}
                flex
                containerStyle={{ marginTop: 0 }}
                disabled={isLoading}
                icon={isLoading ? <ActivityIndicator size="small" color={textColor} /> : undefined}
              />

              <ProfileActionButton
                label={t("profilePage.actions.message")}
                backgroundColor={buttonBg}
                onPress={handleMessagePress}
                flex
                containerStyle={{ marginTop: 0 }}
                disabled={isMessageLoading}
                icon={isMessageLoading ? <ActivityIndicator size="small" color={textColor} /> : undefined}
              />
            </>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  profileRow: {
    marginTop: 10,
    marginLeft: 21,
    flexDirection: "row",
  },

  avatar: {
    width: 85,
    height: 85,
    borderRadius: 100,
  },

  profileContent: {
    flex: 1,
    marginLeft: 25,
    marginRight: 30,
  },

  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 16,
  },
});
