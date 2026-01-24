import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  withSequence,
  cancelAnimation,
  useAnimatedReaction,
  runOnJS,
} from "react-native-reanimated";
import { useTranslation } from "react-i18next";

import SmallMediaItem from "../MediaContainer/SmallMediaItem";
import { useThemeColor } from "@/hooks/useThemeColor";
import { CompetitionPollChoiceProps } from "@/utils/types";
import { styles } from "./Competition.styles";

const AnimatedText = Animated.createAnimatedComponent(Text);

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

  // Ensure percentage is never undefined
  const safePercentage = percentage ?? 0;
  const animatedPercentage = useSharedValue(safePercentage);
  const shakeAnim = useSharedValue(0);
  const [displayedPercentage, setDisplayedPercentage] = useState(safePercentage);

  const ptsLabel = t("pts");

  // -------------------------
  // ANIMATED REACTION (TEXT UPDATE)
  // -------------------------
  useAnimatedReaction(
    () => Math.round(animatedPercentage.value),
    (result) => {
      runOnJS(setDisplayedPercentage)(result);
    }
  );

  // -------------------------
  // EFFECTS
  // -------------------------
  useEffect(() => {
    if (isVoteRequired) {
      if (isVoted) {
        animatedPercentage.value = withTiming(safePercentage, { duration: 1000 });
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
      animatedPercentage.value = safePercentage;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isVoted, safePercentage, orderIndex, isVoteRequired]);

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
        >
          {isVoted ? (
            <View
              style={[
                styles.percentageContainer,
                { backgroundColor: competitionLayoutColor },
              ]}
            >
              <AnimatedText
                style={[styles.pollChoicePercentage, { color: text }]}
              >
                {displayedPercentage} {ptsLabel}
              </AnimatedText>
            </View>
          ) : (
            <View style={styles.removeContainer}>
              <Text style={styles.removeText}>-</Text>
            </View>
          )}

          {rateMedias[index] && (
            <SmallMediaItem
              media={rateMedias[index]}
              isVisible={isVisible}
              size={75}
            />
          )}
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
