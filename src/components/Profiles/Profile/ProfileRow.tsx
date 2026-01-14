import { View, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import RandomGirl from "@/assets/images/randomGirl.png";
import { useThemeColor } from "@/hooks/useThemeColor";
import { userData } from "@/utils/mockData";
import ProfileStats from "../ProfileStats";
import ProfileActionButton from "../ProfileActionButton";

export default function ProfileRow() {
  const textColor = useThemeColor("text");
  const buttonBg = useThemeColor("buttonBackground");

  return (
    <View style={styles.profileRow}>
      <Image
        source={userData.avatar}
        contentFit="cover"
        style={styles.avatar}
      />

      <View style={styles.profileContent}>
        <ProfileStats
          textColor={textColor}
          stats={[
            { value: userData.polls.length, label: "anket" },
            {
              value: userData.followers.length,
              label: "takipçi",
              onPress: () => router.navigate("/followers"),
            },
            {
              value: userData.following.length,
              label: "takip",
              onPress: () => router.navigate("/following"),
            },
          ]}
        />

        <View style={styles.buttonWrapper}>
          <ProfileActionButton
            label="Düzenle"
            backgroundColor={buttonBg}
            onPress={() => router.navigate("/editProfile")}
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

  buttonWrapper: {
    marginTop: 16,
  },
});
