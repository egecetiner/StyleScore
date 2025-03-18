import React, { useEffect } from "react";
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
  orderIndex,
  setOrderIndex,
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
    if (orderIndex === index && !isVoted) {
      shakeAnim.value = withSequence(
        withTiming(-10, { duration: 100, easing: Easing.ease }),
        withTiming(10, { duration: 100, easing: Easing.ease }),
        withTiming(-5, { duration: 100, easing: Easing.ease }),
        withTiming(5, { duration: 100, easing: Easing.ease }),
        withTiming(0, { duration: 100, easing: Easing.ease })
      );
    }
  }, [isVoted, percentage, orderIndex]);

  const animatedProps: any = useAnimatedProps(() => ({
    text: `${Math.round(animatedPercentage.value)} P`,
  }));
  if (rateMedias[index] !== 0) {
    return (
      <View>
        <Pressable
          disabled={isVoted}
          onPress={() => {
            removeMedia && removeMedia(rateMedias[index]);
          }}
          style={[
            styles.smallMediaContainer,
            {
              backgroundColor: competitionLayoutColor,
            },
          ]}
        >
          {isVoted ? (
            <View
              style={[
                styles.percentageContainer,
                { backgroundColor: competitionLayoutColor },
              ]}
            >
              <AnimatedTextInput
                style={[styles.pollChoicePercentage, { color: text }]}
                editable={false}
                animatedProps={animatedProps}
              />
            </View>
          ) : (
            <View style={styles.removeContainer}>
              <Text style={styles.removeText}>-</Text>
            </View>
          )}

          <SmallMediaItem
            media={rateMedias[index]}
            isVisible={isVisible}
            size={75}
          />
        </Pressable>
      </View>
    );
  } else {
    return (
      <Pressable
        onPress={() => {
          setOrderIndex && setOrderIndex(index);
        }}
      >
        <Animated.View
          style={[
            styles.smallMediaContainer,
            {
              borderWidth: orderIndex === index ? 1.35 : 0,
              borderColor:
                orderIndex === index ? competitionBorderColor : "default",
              backgroundColor: competitionLayoutColor,
              transform: [{ translateX: shakeAnim }],
            },
          ]}
        >
          <Text style={[styles.pollChoiceNumber, { color: buttonText }]}>
            {index + 1}
          </Text>
        </Animated.View>
      </Pressable>
    );
  }
};

export default React.memo(PollChoice);
