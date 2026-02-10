import { View, StyleSheet, Pressable } from "react-native";
import { useState } from "react";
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
import ProfilePhotoViewer from "@/components/ProfilePhotoViewer";

export default function ProfileRow() {
  const { t } = useTranslation();
  const { userData: authUserData } = useAuthContext();

  // Use React Query for reactive cache updates (optimistic updates work here)
  const { data: queryUserData } = useUserProfile();

  // Prefer React Query data for reactive updates, fallback to AuthContext
  const userData = queryUserData || authUserData;

  const textColor = useThemeColor("text");
  const buttonBg = useThemeColor("buttonDisabledBackground");
  const [photoViewerVisible, setPhotoViewerVisible] = useState(false);

  const getAvatarSource = () => {
    if (userData?.avatarUrl) {
      return { uri: userData.avatarUrl };
    }
    return BlankProfile;
  };

  return (
    <View style={styles.profileRow}>
      <Pressable
        onPress={userData?.avatarUrl ? () => setPhotoViewerVisible(true) : undefined}
      >
        <Image
          source={getAvatarSource()}
          contentFit="cover"
          style={styles.avatar}
        />
      </Pressable>

      {userData?.avatarUrl ? (
        <ProfilePhotoViewer
          visible={photoViewerVisible}
          imageUri={userData.avatarUrl}
          onClose={() => setPhotoViewerVisible(false)}
        />
      ) : null}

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
