import { View, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useAuthContext } from "@/context/AuthContext";
import { useUserProfile } from "@/api/queries/useUserQueries";
import { routerPathnames } from "@/utils/constants/routes";
import ProfileStats from "../ProfileStats";
import ProfileActionButton from "../ProfileActionButton";
import { useTranslation } from "react-i18next";
import BlankProfile from "@/assets/images/blank-profile.webp";
import { optimizeAvatarUrl } from "@/utils/optimizeImageUrl";

export default function ProfileRow() {
  const { t } = useTranslation();
  const { userData: authUserData } = useAuthContext();

  // Use React Query for reactive cache updates (optimistic updates work here)
  const { data: queryUserData } = useUserProfile();

  // Prefer React Query data for reactive updates, fallback to AuthContext
  const userData = queryUserData || authUserData;

  const textColor = useThemeColor("text");
  const buttonBg = useThemeColor("buttonDisabledBackground");

  const getAvatarSource = () => {
    const optimizedUrl = optimizeAvatarUrl(userData?.avatarUrl);
    if (optimizedUrl) {
      return { uri: optimizedUrl };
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
              onPress: () => router.navigate({
                pathname: routerPathnames.followers,
                params: { userId: userData?.id }
              }),
            },
            {
              value: userData?.followingCount || 0,
              label: t("following"),
              onPress: () => router.navigate({
                pathname: routerPathnames.following,
                params: { userId: userData?.id }
              }),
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
