import React, { useEffect, useState } from "react";
import { View, Text, Pressable } from "react-native";
import SmallMediaItem from "../MediaContainer/SmallMediaItem";
import { useThemeColor } from "@/hooks/useThemeColor";
import { CompetitionPollChoiceProps } from "@/utils/types";
import { styles } from "./Competition.styles";
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withTiming,
  Easing,
  withSequence,
} from "react-native-reanimated";
import { TextInput } from "react-native";

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

const PollChoice = ({
  index,
  isVoted,
  percentage,
  isVisible,
  rateMedias,
  removeMedia,
}: CompetitionPollChoiceProps) => {
  const buttonText = useThemeColor("buttonText");
  const competitionLayoutColor = useThemeColor("competitionLayoutColor");
  const text = useThemeColor("text");
  const competitionBorderColor = useThemeColor("competitionBorderColor");

  const animatedPercentage = useSharedValue(0);
  const shakeAnim = useSharedValue(0);

  useEffect(() => {
    if (isVoted) {
      animatedPercentage.value = withTiming(percentage, { duration: 1000 });
    }

    if (rateMedias.length === index + 1 && !isVoted) {
      shakeAnim.value = withSequence(
        withTiming(-10, { duration: 100, easing: Easing.ease }),
        withTiming(10, { duration: 100, easing: Easing.ease }),
        withTiming(-5, { duration: 100, easing: Easing.ease }),
        withTiming(5, { duration: 100, easing: Easing.ease }),
        withTiming(0, { duration: 100, easing: Easing.ease })
      );
    }
  }, [isVoted, percentage, rateMedias.length]);

  const animatedProps: any = useAnimatedProps(() => ({
    text: `${Math.round(animatedPercentage.value)}%`,
  }));

  return (
    <View>
      <Animated.View
        style={[
          styles.smallMediaContainer,
          {
            borderWidth: rateMedias.length === index ? 1 : 0,
            borderColor:
              rateMedias.length === index ? competitionBorderColor : "default",
            backgroundColor: competitionLayoutColor,
            transform: [{ translateX: shakeAnim }],
          },
        ]}
      >
        {rateMedias.length > index ? (
          <Pressable
            disabled={isVoted}
            onPress={() => {
              removeMedia && removeMedia(rateMedias[index]);
            }}
          >
            {isVoted ? null : (
              <View style={styles.removeContainer}>
                <Text style={styles.removeText}>-</Text>
              </View>
            )}
            <SmallMediaItem media={rateMedias[index]} isVisible={isVisible} />
          </Pressable>
        ) : (
          <Text style={[styles.pollChoiceNumber, { color: buttonText }]}>
            {index + 1}
          </Text>
        )}
      </Animated.View>
      {isVoted ? (
        <AnimatedTextInput
          style={[styles.pollChoicePercentage, { color: text }]}
          editable={false}
          animatedProps={animatedProps}
        />
      ) : null}
    </View>
  );
};

export default React.memo(PollChoice);
