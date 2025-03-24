import React from "react";
import {
  View,
  StyleSheet,
  Text,
  useColorScheme,
  Pressable,
  TouchableOpacity,
} from "react-native";
import RightArrow from "@/assets/icons/right-arrow.svg";
import LogOutIcon from "@/assets/icons/log-out.svg";
import DeleteAccountIcon from "@/assets/icons/delete-account.svg";
import TermsPolicy from "@/assets/icons/terms-policy.svg";
import TermsPolicyDark from "@/assets/icons/terms-policy-dark.svg";
import LanguageIcon from "@/assets/icons/language.svg";
import ChangePasswordIcon from "@/assets/icons/change-password.svg";
import { useThemeColor } from "@/hooks/useThemeColor";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";

const Profile = () => {
  const background = useThemeColor("background");
  const textColor = useThemeColor("text");
  const borderColor = useThemeColor("borderColor");
  const isDarkMode = useColorScheme() === "dark";
  const { t } = useTranslation();
  const items = [
    {
      onPress: () => {
        router.push({
          pathname: "/(tabs)/(profile)/myPolls",
          params: { title: t("myPolls") },
        });
      },
      title: t("myPolls"),
      icon: (
        <View style={styles.rightArrowContainer}>
          <RightArrow color={textColor} />
        </View>
      ),
    },
    {
      onPress: () => {
        router.push({
          pathname: "/(tabs)/(profile)/votedPolls",
          params: { title: "Oyladığım Anketler" },
        });
      },
      title: "Oyladığım Anketler",
      icon: (
        <View style={styles.rightArrowContainer}>
          <RightArrow color={textColor} />
        </View>
      ),
    },
    // { onPress: () => { console.log("asd1") }, title: 'Change Password', icon: <ChangePasswordIcon color={textColor} /> },
    {
      onPress: () => {
        router.push({
          pathname: "/(tabs)/(profile)/changeLanguage",
        });
      },
      title: t("changeLanguage"),
      icon: <LanguageIcon color={textColor} />,
    },
    {
      onPress: () => {
        console.log("asd3");
      },
      title: t("termsPolicy"),
      icon: isDarkMode ? <TermsPolicyDark /> : <TermsPolicy />,
    },
    // { onPress: () => { console.log("asd4") }, title: 'Log out', icon: <LogOutIcon color={textColor} /> },
    {
      onPress: () => {
        console.log("asd5");
      },
      title: t("deleteAccount"),
      icon: <DeleteAccountIcon color={textColor} />,
      containerStyle: { paddingLeft: 38, marginLeft: 0 },
    },
  ];

  return (
    <View style={[styles.container, { backgroundColor: background }]}>
      {items.map(({ onPress, title, icon, containerStyle }, index) => (
        <TouchableOpacity
        activeOpacity={1}
          onPress={onPress}
          key={index}
          style={[styles.row, { borderColor: borderColor }, containerStyle]}
        >
          <Text style={[styles.containerTitle, { color: textColor }]}>
            {title}
          </Text>
          {icon}
        </TouchableOpacity>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  row: {
    height: 70,
    borderBottomWidth: 1,
    marginLeft: 38,
    paddingRight: 40,
    display: "flex",
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  containerTitle: {
    fontFamily: "SenBold",
    fontSize: 20,
  },
  rightArrowContainer: {
    display: "flex",
    width: 20,
    height: 20,
    justifyContent: "center",
    alignItems: "center"
  },
});

export default Profile;
