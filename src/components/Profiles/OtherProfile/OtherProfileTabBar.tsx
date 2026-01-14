import { useThemeColor } from "@/hooks/useThemeColor";
import {
  View,
  Pressable,
  Animated,
  useWindowDimensions,
  StyleSheet,
} from "react-native";

interface TabBarProps {
  navigationState: any;
  position: Animated.AnimatedInterpolation<number>;
  setIndex: (index: number) => void;
}

const TAB_COUNT = 2; // 2 tab

const OtherProfileTabBar = ({
  navigationState,
  position,
  setIndex,
}: TabBarProps) => {
  const backgroundColor = useThemeColor("background");
  const textColor = useThemeColor("text");
  const layout = useWindowDimensions();

  const tabWidth = layout.width / TAB_COUNT;
  const indicatorWidth = tabWidth / 2; // istenirse değiştirilebilir

  const inputRange = navigationState.routes.map((_: any, i: number) => i);

  const translateX = position.interpolate({
    inputRange,
    outputRange: inputRange.map(
      (i: number) => i * tabWidth + (tabWidth - indicatorWidth) / 2
    ),
  });

  return (
    <View style={{ backgroundColor }}>
      <View style={styles.row}>
        {navigationState.routes.map((route: any, i: number) => {
          const focused = navigationState.index === i;
          const Icon = focused ? route.activeIcon : route.icon;

          const opacity = position.interpolate({
            inputRange,
            outputRange: inputRange.map((idx: number) =>
              idx === i ? 1 : 0.4
            ),
          });

          return (
            <Pressable
              key={route.key}
              style={[styles.tabItem, { width: tabWidth }]}
              onPress={() => setIndex(i)}
            >
              <Animated.View style={{ opacity }}>
                <Icon width={20} height={20} color={textColor} />
              </Animated.View>
            </Pressable>
          );
        })}
      </View>

      <Animated.View
        style={[
          styles.indicator,
          {
            width: indicatorWidth,
            backgroundColor: textColor,
            transform: [{ translateX }],
          },
        ]}
      />
    </View>
  );
};

export default OtherProfileTabBar;

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
  },
  tabItem: {
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  indicator: {
    height: 1,
    borderRadius: 2,
  },
});
