import React, { useEffect } from "react";
import { View, Text, TouchableOpacity, TextInput } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedProps,
  useAnimatedStyle,
  withTiming,
  Easing,
  withSequence,
  cancelAnimation,
} from "react-native-reanimated";
import { useTranslation } from "react-i18next";

import SmallMediaItem from "../MediaContainer/SmallMediaItem";
import { useThemeColor } from "@/hooks/useThemeColor";
import { CompetitionPollChoiceProps } from "@/utils/types";
import { styles } from "./Competition.styles";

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
  isVoteRequired,
}: CompetitionPollChoiceProps) => {
  const { t } = useTranslation();

  const buttonText = useThemeColor("buttonText");
  const competitionLayoutColor = useThemeColor("competitionLayoutColor");
  const text = useThemeColor("text");
  const competitionBorderColor = useThemeColor("competitionBorderColor");

  const animatedPercentage = useSharedValue(percentage);
  const shakeAnim = useSharedValue(0);

  const ptsLabel = t("pts");

  // -------------------------
  // EFFECTS
  // -------------------------
  useEffect(() => {
    if (isVoteRequired) {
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

      return () => {
        cancelAnimation(animatedPercentage);
        cancelAnimation(shakeAnim);
      };
    } else {
      animatedPercentage.value = percentage;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isVoted, percentage, orderIndex, isVoteRequired]);

  // -------------------------
  // ANIMATED PROPS (TEXT)
  // -------------------------
  const animatedProps = useAnimatedProps(() => ({
    // @ts-ignore
    text: `${Math.round(animatedPercentage.value)} ${ptsLabel}`,
  }));

  // -------------------------
  // ANIMATED STYLE (SHAKE)
  // -------------------------
  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeAnim.value }],
  }));

  // -------------------------
  // RENDER
  // -------------------------
  if (rateMedias[index] !== 0) {
    return (
      <View>
        <TouchableOpacity
          activeOpacity={1}
          disabled={isVoted}
          onPress={() => {
            removeMedia && removeMedia(rateMedias[index]);
          }}
          style={[
            styles.smallMediaContainer,
            { backgroundColor: competitionLayoutColor },
          ]}
          accessibilityRole="button"
          accessibilityLabel={t("accessibility.removeMedia") || "Remove Media"}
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
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <TouchableOpacity
      activeOpacity={1}
      disabled={isVoted}
      onPress={() => {
        setOrderIndex && setOrderIndex(index);
      }}
      accessibilityRole="button"
      accessibilityLabel={`${t("accessibility.selectRank") || "Select Rank"} ${index + 1}`}
    >
      <Animated.View
        style={[
          styles.smallMediaContainer,
          {
            borderWidth: orderIndex === index ? 1.35 : 0,
            borderColor:
              orderIndex === index ? competitionBorderColor : undefined,
            backgroundColor: competitionLayoutColor,
          },
          shakeStyle, // ✅ SADECE BURADA shared value
        ]}
      >
        <Text style={[styles.pollChoiceNumber, { color: buttonText }]}>
          {index + 1}
        </Text>
      </Animated.View>
    </TouchableOpacity>
  );
};

// Custom comparison function for React.memo optimization
function areEqual(prevProps: CompetitionPollChoiceProps, nextProps: CompetitionPollChoiceProps) {
  // Only re-render if props that affect rendering actually changed
  return (
    prevProps.index === nextProps.index &&
    prevProps.isVoted === nextProps.isVoted &&
    prevProps.percentage === nextProps.percentage &&
    prevProps.isVisible === nextProps.isVisible &&
    prevProps.orderIndex === nextProps.orderIndex &&
    prevProps.isVoteRequired === nextProps.isVoteRequired &&
    prevProps.rateMedias[prevProps.index] === nextProps.rateMedias[nextProps.index]
  );
}

PollChoice.displayName = "PollChoice";

export default React.memo(PollChoice, areEqual);
