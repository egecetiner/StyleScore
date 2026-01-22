import { View, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useAuthContext } from "@/context/AuthContext";
import { routerPathnames } from "@/utils/constants/routes";
import ProfileStats from "../ProfileStats";
import ProfileActionButton from "../ProfileActionButton";
import { useTranslation } from "react-i18next";
import BlankProfile from "@/assets/images/blank-profile.png";

export default function ProfileRow() {
  const { t } = useTranslation();
  const { userData } = useAuthContext();
  const textColor = useThemeColor("text");
  const buttonBg = useThemeColor("buttonDisabledBackground");

  const getAvatarSource = () => {
    if (userData?.avatarUrl) {
      return { uri: userData.avatarUrl };
    }
    return BlankProfile;
  };

  return (
    <View style={styles.profileRow}>
      <Image
        source={getAvatarSource()}
        contentFit="cover"
        style={styles.avatar}
      />

      <View style={styles.profileContent}>
        <ProfileStats
          textColor={textColor}
          stats={[
            { value: userData?.pollsCount || 0, label: t("polls") },
            {
              value: userData?.followersCount || 0,
              label: t("followers"),
              onPress: () => router.navigate(routerPathnames.followers),
            },
            {
              value: userData?.followingCount || 0,
              label: t("following"),
              onPress: () => router.navigate(routerPathnames.following),
            },
          ]}
        />

        <ProfileActionButton
          label={t("edit")}
          backgroundColor={buttonBg}
          onPress={() => router.navigate(routerPathnames.editProfile)}
        />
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

  buttonWrapper: {
    marginTop: 16,
  },
});
