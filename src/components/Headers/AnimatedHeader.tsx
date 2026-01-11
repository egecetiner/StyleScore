import { TouchableOpacity, Animated, View, Text } from "react-native";
import Logo from "@/assets/icons/logo.svg";
import Filter from "@/assets/icons/filter.svg";
import Chat from "@/assets/icons/chat.svg";
import { useThemeColor } from "@/hooks/useThemeColor";
import { AnimatedHeaderTypes } from "@/utils/types";
import BackIcon from "@/assets/icons/back.svg";
import { router } from "expo-router";
import { useLocalSearchParams } from "expo-router";
import { styles } from "./Headers.styles";
import { userData } from "@/utils/mockData";
import { routerPathnames } from "@/utils/constants/routes";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { debounce } from "@/utils/scripts/basicScripts";

const AnimatedHeader = ({
  setOpenFilters,
  scrollY,
}: AnimatedHeaderTypes) => {

  const textColor = useThemeColor("text");
  const borderColor = useThemeColor("borderColor");
  const headerBackground = useThemeColor("headerBackground");
  const { title } = useLocalSearchParams();
  const insets = useSafeAreaInsets();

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
      <Animated.View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-between', width: '100%', opacity: contentOpacity }}>
        {!title ? (
          <Logo color={textColor} />
        ) : (
          <View style={styles.animatedDetailsHeaderLeft}>
            <TouchableOpacity
              activeOpacity={1}
              onPress={() => router.back()}
              style={styles.animatedBackButton}
            >
              <BackIcon color={textColor} />
            </TouchableOpacity>
            <Text style={[styles.animatedSemiHeaderText, { color: textColor }]}>
              {title}
            </Text>
          </View>
        )}
        <View style={{ flexDirection: "row" }}>
          {!title ? (
            <TouchableOpacity
              onPress={debounce(() => router.push(routerPathnames.chat),500)}
              style={styles.chatIconContainer}
            >
              {userData.nonReadChatCount > 0 && (
                <View
                  style={{
                    position: "absolute",
                    top: 0,
                    backgroundColor: "#A52A2A",
                    width: 18,
                    height: 18,
                    borderRadius: 20,
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    zIndex: 100,
                  }}
                >
                  <Text
                    style={{
                      color: "white",
                      fontSize: 12,
                      fontFamily: "IBMPlexSansBold",
                      textAlign: "center",
                      lineHeight: 14
                    }}
                  >
                    {userData.nonReadChatCount}
                  </Text>
                </View>
              )}
              <Chat width={24} height={24} color={textColor} />
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            onPress={setOpenFilters}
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
