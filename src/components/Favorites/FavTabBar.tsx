import { useThemeColor } from "@/hooks/useThemeColor";
import {
  View,
  Pressable,
  Animated,
  useWindowDimensions,
  StyleSheet,
} from "react-native";

interface StylistsTabBarProps {
  navigationState: any;
  position: Animated.AnimatedInterpolation<number>;
  setIndex: (index: number) => void;
}

const FavTabBar = ({
  navigationState,
  position,
  setIndex,
}: StylistsTabBarProps) => {
  const backgroundColor = useThemeColor("background");
  const textColor = useThemeColor("text");
  const layout = useWindowDimensions();

  const inputRange = navigationState.routes.map((_: any, i: number) => i);

  const translateX = position.interpolate({
    inputRange,
    outputRange: inputRange.map(
      (i: number) => i * (layout.width / 3) + layout.width / 12
    ),
  });

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <View style={styles.row}>
        {navigationState.routes.map((route: any, i: number) => {
          const opacity = position.interpolate({
            inputRange,
            outputRange: inputRange.map((idx: number) =>
              idx === i ? 1 : 0.5
            ),
          });

          return (
            <Pressable
              key={route.key}
              style={[styles.tabItem, { width: layout.width / 3 }]}
              onPress={() => setIndex(i)}
              accessibilityRole="button"
              accessibilityLabel={route.title}
              accessibilityState={{ selected: i === navigationState.index }}
            >
              <Animated.Text
                style={[
                  styles.tabText,
                  { color: textColor, opacity },
                ]}
              >
                {route.title}
              </Animated.Text>
            </Pressable>
          );
        })}
      </View>

      <Animated.View
        style={[
          styles.indicator,
          {
            width: layout.width / 6,
            backgroundColor: textColor,
            transform: [{ translateX }],
          },
        ]}
      />
    </View>
  );
};

export default FavTabBar;

const styles = StyleSheet.create({
  container: {},
  row: {
    flexDirection: "row",
  },
  tabItem: {
    height: 40,
    justifyContent: "center",
    alignItems: "center",
    marginTop: -10
  },
  tabText: {
    fontSize: 16,
    fontFamily: "IBMPlexSans",
  },
  indicator: {
    height: 1,
    borderRadius: 2,
  },
});
