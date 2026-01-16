import { View, TouchableOpacity, Animated } from "react-native";
import React, { useEffect, useRef } from "react";
import ArrowDown from "@/assets/icons/arrow-down.svg";
import { styles } from "./ProgressBar.styles";
import { CloseProgressBarProps } from "@/utils/types";
import { useThemeColor } from "@/hooks/useThemeColor";

const CloseProgressBar: React.FC<CloseProgressBarProps> = ({
  progressPercentage,
  toggleProgressBar,
}) => {
  const text = useThemeColor("text");
  const progressBar = useThemeColor("progressBar");

  const animatedWidth = useRef(new Animated.Value(progressPercentage)).current;

  useEffect(() => {
    Animated.timing(animatedWidth, {
      toValue: progressPercentage,
      duration: 500,
      useNativeDriver: false,
    }).start();
  }, [progressPercentage]);

  const widthInterpolation = animatedWidth.interpolate({
    inputRange: [0, 100],
    outputRange: ["0%", "100%"],
  });

  return (
    <TouchableOpacity
      activeOpacity={1}
      onPress={toggleProgressBar}
      style={styles.closeProgressBarContent}
    >
      <View
        style={[
          styles.closeProgressBarOutside,
          { backgroundColor: progressBar },
        ]}
      >
        <Animated.View
          style={[
            styles.closeProgressBarInside,
            { width: widthInterpolation, backgroundColor: text },
          ]}
        ></Animated.View>
      </View>
      <View>
        <ArrowDown color={text} />
      </View>
    </TouchableOpacity>
  );
};

export default CloseProgressBar;
