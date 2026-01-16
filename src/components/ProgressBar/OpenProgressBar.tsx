import { View, Text, TouchableOpacity, Animated } from "react-native";
import React, { useEffect, useRef } from "react";
import ArrowUp from "@/assets/icons/arrow-up.svg";
import { styles } from "./ProgressBar.styles";
import { OpenProgressBarContentProps } from "@/utils/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useTranslation } from "react-i18next";

const OpenProgressBarContent: React.FC<OpenProgressBarContentProps> = ({
  progress,
  targetProgress,
  progressPercentage,
  toggleProgressBar,
}) => {
  const { t } = useTranslation();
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
      style={styles.openProgressBarContent}
    >
      <View style={styles.openProgressBarTextContainer}>
        <Text style={[styles.openProgressBarText, { color: text }]}>
          {t("rewardProgress", { targetProgress })}
        </Text>
        <ArrowUp color={text} />
      </View>
      <Text style={[styles.openProgressBarCount, { color: text }]}>
        {progress}/{targetProgress}
      </Text>
      <View
        style={[
          styles.openProgressBarOutside,
          { backgroundColor: progressBar },
        ]}
      >
        <Animated.View
          style={[
            styles.openProgressBarInside,
            { width: widthInterpolation, backgroundColor: text },
          ]}
        ></Animated.View>
      </View>
    </TouchableOpacity>
  );
};

export default OpenProgressBarContent;
