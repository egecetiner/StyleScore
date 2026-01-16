import {
  TouchableOpacity,
  Animated,
  View,
  Text,
  StyleSheet,
} from "react-native";
import Logo from "@/assets/icons/logo.svg";
import Filter from "@/assets/icons/filter.svg";
import Chat from "@/assets/icons/chat.svg";
import { useThemeColor } from "@/hooks/useThemeColor";
import { AnimatedHeaderTypes } from "@/utils/types";
import { router, useLocalSearchParams } from "expo-router";
import { userData } from "@/utils/mockData";
import { routerPathnames } from "@/utils/constants/routes";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";

const AnimatedHeader = ({
  setOpenFilters,
  scrollY,
}: AnimatedHeaderTypes) => {
  const textColor = useThemeColor("text");
  const borderColor = useThemeColor("borderColor");
  const headerBackground = useThemeColor("headerBackground");
  const { title } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();

  const translateY = scrollY.interpolate({
    inputRange: [0, 45],
    outputRange: [0, -45],
    extrapolate: "clamp",
  });

  const contentOpacity = scrollY.interpolate({
    inputRange: [0, 45],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });

  return (
    <Animated.View
      style={[
        styles.animatedHeader,
        {
          borderColor,
          backgroundColor: headerBackground,
          transform: [{ translateY }],
          paddingLeft: title ? 0 : 21,
          paddingTop: insets.top,
          height: 40 + insets.top,
        },
      ]}
    >
      <Animated.View
        style={[styles.headerContent, { opacity: contentOpacity }]}
      >
        <Logo color={textColor} />

        <View style={styles.rightIcons}>
          <TouchableOpacity
            onPress={() => router.navigate(routerPathnames.chat)}
            style={styles.chatIconContainer}
            accessibilityRole="button"
            accessibilityLabel={t("header.chat") || "Chat"}
            accessibilityHint={userData.nonReadChatCount > 0 ? `${userData.nonReadChatCount} unread messages` : "No unread messages"}
          >
            {userData.nonReadChatCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {userData.nonReadChatCount}
                </Text>
              </View>
            )}
            <Chat width={24} height={24} color={textColor} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={setOpenFilters}
            style={styles.filterIconContainer}
            accessibilityRole="button"
            accessibilityLabel={t("header.filter") || "Filter"}
          >
            <Filter color={textColor} />
          </TouchableOpacity>
        </View>
      </Animated.View>
    </Animated.View>
  );
};

export default AnimatedHeader;

const styles = StyleSheet.create({
  animatedHeader: {
    position: "absolute",
    top: 0,
    right: 0,
    left: 0,
    elevation: 4,
    zIndex: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    overflow: "hidden",
  },
  headerContent: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
  },
  rightIcons: {
    flexDirection: "row",
  },
  filterIconContainer: {
    height: 45,
    alignItems: "flex-end",
    justifyContent: "flex-end",
    paddingBottom: 18,
    paddingRight: 12,
    paddingLeft: 8,
  },
  chatIconContainer: {
    height: 45,
    alignItems: "flex-end",
    justifyContent: "flex-end",
    paddingBottom: 18,
    paddingRight: 10,
    paddingLeft: 12,
  },
  badge: {
    position: "absolute",
    top: 0,
    backgroundColor: "#A52A2A",
    width: 18,
    height: 18,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 100,
  },
  badgeText: {
    color: "white",
    fontSize: 12,
    fontFamily: "IBMPlexSansBold",
    textAlign: "center",
    lineHeight: 14,
  },
});
