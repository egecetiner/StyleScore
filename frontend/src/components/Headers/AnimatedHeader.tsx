import {
  TouchableOpacity,
  Animated,
  View,
  Text,
  StyleSheet,
  Platform,
} from "react-native";
import Logo from "@/assets/icons/logo.svg";
import Filter from "@/assets/icons/filter.svg";
import Chat from "@/assets/icons/chat.svg";
import { useThemeColor } from "@/hooks/useThemeColor";
import { AnimatedHeaderTypes } from "@/utils/types";
import { router, useLocalSearchParams } from "expo-router";
import { routerPathnames } from "@/utils/constants/routes";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMemo } from "react";
import { usePostHog } from "posthog-react-native";
import { useUnreadChatCount } from "@/api/queries/useChatQueries";

const HEADER_HEIGHT = 45;

const AnimatedHeader = ({
  setOpenFilters,
  scrollY,
  clampedScrollY,
}: AnimatedHeaderTypes) => {
  const textColor = useThemeColor("text");
  const borderColor = useThemeColor("borderColor");
  const headerBackground = useThemeColor("headerBackground");
  const { title } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const posthog = usePostHog();

  const { data: unreadChatCount = 0 } = useUnreadChatCount();

  // When scrollY is 0 or negative (at top of list), header should be fully visible
  // We create a factor that interpolates from 1 (no override) to 0 (force visible) based on scrollY
  // scrollY <= 0: factor = 0 (header visible)
  // scrollY >= HEADER_HEIGHT: factor = 1 (use diffClamp value)
  const scrollBasedFactor = useMemo(() =>
    scrollY.interpolate({
      inputRange: [0, HEADER_HEIGHT],
      outputRange: [0, 1],
      extrapolate: "clamp",
    }),
    [scrollY]
  );

  // The clamped value for translation (from diffClamp)
  const clampedTranslateValue = useMemo(() =>
    clampedScrollY.interpolate({
      inputRange: [0, HEADER_HEIGHT],
      outputRange: [0, -HEADER_HEIGHT],
      extrapolate: "clamp",
    }),
    [clampedScrollY]
  );

  // Final translation: multiply by scroll factor so at top (scrollY=0) it's always 0
  const finalTranslate = useMemo(() =>
    Animated.multiply(clampedTranslateValue, scrollBasedFactor),
    [clampedTranslateValue, scrollBasedFactor]
  );

  // For opacity, we need to invert the logic:
  // When at top (scrollBasedFactor = 0), opacity should be 1
  // Otherwise, use the diffClamp-based opacity
  const clampedOpacityValue = useMemo(() =>
    clampedScrollY.interpolate({
      inputRange: [0, HEADER_HEIGHT],
      outputRange: [1, 0],
      extrapolate: "clamp",
    }),
    [clampedScrollY]
  );

  // Combine: opacity = clampedOpacity * scrollFactor + 1 * (1 - scrollFactor)
  // Simplified: opacity = clampedOpacity * scrollFactor + 1 - scrollFactor
  const contentOpacity = useMemo(() =>
    Animated.add(
      Animated.multiply(clampedOpacityValue, scrollBasedFactor),
      Animated.subtract(1, scrollBasedFactor)
    ),
    [clampedOpacityValue, scrollBasedFactor]
  );

  const isAndroid = Platform.OS === "android";
  const isLargeInset = insets.top >= 30;

  return (
    <Animated.View
      style={[
        styles.animatedHeader,
        {
          borderColor,
          backgroundColor: headerBackground,
          transform: [{ translateY: finalTranslate }],
          paddingLeft: title ? 0 : 21,
          paddingTop: isAndroid
            ? isLargeInset
              ? insets.top + 5
              : insets.top + 10
            : insets.top,

          height: isAndroid
            ? isLargeInset
              ? 45 + insets.top
              : 50 + insets.top
            : 40 + insets.top,
        },
      ]}
    >
      <Animated.View
        style={[styles.headerContent, { opacity: contentOpacity }]}
      >
        <Logo color={textColor} />

        <View style={styles.rightIcons}>
          <TouchableOpacity
            onPress={() => {
              posthog?.capture("header_chat_clicked", {
                non_read_count: unreadChatCount
              });
              router.navigate(routerPathnames.chat);
            }}
            style={styles.chatIconContainer}
          >
            {unreadChatCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {unreadChatCount}
                </Text>
              </View>
            )}
            <Chat width={24} height={24} color={textColor} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              posthog?.capture("header_filter_clicked");
              setOpenFilters();
            }}
            style={styles.filterIconContainer}
          >
            <Filter color={textColor} />
          </TouchableOpacity>
        </View>
      </Animated.View>
    </Animated.View>
  );
};

export default AnimatedHeader;

AnimatedHeader.displayName = "AnimatedHeader";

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
    fontFamily: "ibmplexsans-bold",
    textAlign: "center",
    lineHeight: 14,
  },
});
