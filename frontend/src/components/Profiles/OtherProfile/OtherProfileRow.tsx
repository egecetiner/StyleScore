import { View, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { useState, useEffect } from "react";
import { router } from "expo-router";
import { routerPathnames } from "@/utils/constants/routes";

import RandomGirl from "@/assets/images/randomGirl.png";
import { useThemeColor } from "@/hooks/useThemeColor";
import { BottomSheetType } from "@/utils/types";
import ProfileStats from "../ProfileStats";
import ProfileActionButton from "../ProfileActionButton";
import { useTranslation } from "react-i18next";
import { UserProfile } from "@/api/client";

interface Props {
  openSheet: (type: BottomSheetType) => void;
  userId?: string;
  user?: UserProfile | null;
}

export default function OtherProfileRow({ openSheet, userId, user }: Props) {
  const { t } = useTranslation();
  const [isFollowed, setIsFollowed] = useState(false);

  const textColor = useThemeColor("text");
  const buttonBg = useThemeColor("buttonDisabledBackground");
  const followBg = useThemeColor("rateColor");

  return (
    <View style={styles.profileRow}>
      <Image
        source={user?.avatarUrl ? { uri: user.avatarUrl } : RandomGirl}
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
          <ProfileActionButton
            label={isFollowed ? t("profilePage.actions.unfollow") : t("profilePage.actions.follow")}
            backgroundColor={isFollowed ? buttonBg : followBg}
            onPress={() => setIsFollowed(p => !p)}
            flex
            containerStyle={{ marginTop: 0 }}
          />

          <ProfileActionButton
            label={t("profilePage.actions.message")}
            backgroundColor={buttonBg}
            onPress={() => openSheet(BottomSheetType.Message)}
            flex
            containerStyle={{ marginTop: 0 }}
          />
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
