import { View, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useThemeColor } from "@/hooks/useThemeColor";
import { userData } from "@/utils/mockData";
import { routerPathnames } from "@/utils/constants/routes";
import ProfileStats from "../ProfileStats";
import ProfileActionButton from "../ProfileActionButton";
import { useTranslation } from "react-i18next";
import BlankProfile from "@/assets/images/blank-profile.png";

export default function ProfileRow() {
  const { t } = useTranslation();
  const textColor = useThemeColor("text");
  const buttonBg = useThemeColor("buttonDisabledBackground");

  return (
    <View style={styles.profileRow}>
      <Image
        source={userData.avatar || BlankProfile}
        contentFit="cover"
        style={styles.avatar}
      />

      <View style={styles.profileContent}>
        <ProfileStats
          textColor={textColor}
          stats={[
            { value: userData.polls.length, label: t("polls") },
            {
              value: userData.followers.length,
              label: t("followers"),
              onPress: () => router.navigate(routerPathnames.followers),
            },
            {
              value: userData.following.length,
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
