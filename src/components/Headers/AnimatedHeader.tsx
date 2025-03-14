import {
  TouchableOpacity,
  Animated,
  View,
  Pressable,
  Text,
} from "react-native";
import Logo from "@/assets/icons/logo.svg";
import Filter from "@/assets/icons/filter.svg";
import { useThemeColor } from "@/hooks/useThemeColor";
import { AnimatedHeaderTypes } from "@/utils/types";
import BackIcon from "@/assets/icons/back.svg";
import { router } from "expo-router";
import { useLocalSearchParams } from "expo-router";
import { styles } from "./Headers.styles";

const AnimatedHeader = ({
  setOpenFilters,
  translateY,
}: AnimatedHeaderTypes) => {
  const textColor = useThemeColor("text");
  const borderColor = useThemeColor("borderColor");
  const headerBackground = useThemeColor("headerBackground");
  const { title } = useLocalSearchParams();
  return (
    <Animated.View
      style={[
        styles.animatedHeader,
        {
          borderColor,
          backgroundColor: headerBackground,
          transform: [{ translateY }],
          paddingLeft: title ? 0 : 21
        },
      ]}
    >
      {!title ? (
        <Logo color={textColor} />
      ) : (
        <View style={styles.animatedDetailsHeaderLeft}>
          <Pressable onPress={() => router.back()} style={styles.animatedBackButton}>
            <BackIcon color={textColor} />
          </Pressable>
          <Text style={[styles.animatedSemiHeaderText, { color: textColor }]}>
            {title}
          </Text>
        </View>
      )}
      <TouchableOpacity
        onPress={setOpenFilters}
        style={styles.filterIconContainer}
      >
        <Filter color={textColor} />
      </TouchableOpacity>
    </Animated.View>
  );
};

export default AnimatedHeader;

