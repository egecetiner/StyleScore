import React, { useCallback, useEffect, useMemo, useState } from "react";
import { BestPiecePollChoiceProps } from "@/utils/types";
import { Text, Animated, TouchableOpacity } from "react-native";
import { styles } from "./BestPiece.styles";
import { useThemeColor } from "@/hooks/useThemeColor";
import i18n from "@/i18n";

const PollChoice = ({
  positionAnim,
  percentage,
  isVoted,
  handleVote,
  style,
  text,
  index,
  votedChoice
}: BestPiecePollChoiceProps) => {
  // votedChoice can be the index (number) or sometimes an array from API
  const [isSelected, setIsSelected] = useState(() =>
    typeof votedChoice === 'number' ? votedChoice === index : false
  );
  const [isPressing, setIsPressing] = useState(false);
  const currentLanguage = i18n.language;

  // Sync isSelected with votedChoice prop when it changes (FlashList recycling fix)
  useEffect(() => {
    const shouldBeSelected = typeof votedChoice === 'number' ? votedChoice === index : false;
    setIsSelected(shouldBeSelected);
  }, [votedChoice, index]);

  // Keep layoutCondition stable - only depends on positionAnim and percentage
  // This prevents animation flicker when isSelected changes
  const layoutCondition = useMemo(() => {
    const borderRadius = percentage === "100" ? 10 : 0;
    return {
      right: positionAnim,
      borderTopRightRadius: borderRadius,
      borderBottomRightRadius: borderRadius,
    };
  }, [positionAnim, percentage]);

  const textColor = useThemeColor("text");
  const pollChoiceBackground = useThemeColor("pollChoiceBackground");
  const bestLayout = useThemeColor("bestLayoutColor");

  const handleVoteAgain = useCallback(() => {
    setIsSelected(true);
    handleVote && handleVote(index);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handleVote, index]);

  const containerStyleCondition = useMemo(
    () => ({
      borderWidth: isSelected || isPressing ? 1 : 0,
      borderColor: textColor,
    }),
    [isSelected, isPressing, textColor]
  );

  return (
    <TouchableOpacity
      activeOpacity={1}
      onPressIn={() => setIsPressing(true)}
      onPressOut={() => setIsPressing(false)}
      onPress={handleVoteAgain}
      disabled={isVoted}
      style={[
        styles.pollChoiceContainer,
        style,
        containerStyleCondition,
        { backgroundColor: pollChoiceBackground },
      ]}
    >
      {isVoted && (
        <Animated.View
          style={[
            styles.layoutHot,
            { backgroundColor: bestLayout },
            layoutCondition,
            // Height is separate to not interfere with animation
            { height: isSelected ? 38 : 40 },
          ]}
        />
      )}
      <Text style={[styles.pollChoiceText, { color: textColor }]}>{text}</Text>
      {isVoted && (
        <Text style={[styles.percentageText, { color: textColor }]}>
          {currentLanguage === "tr-TR" ? `%${percentage ?? "0"}` : `${percentage ?? "0"}%`}
        </Text>
      )}
    </TouchableOpacity>
  );
};

const MemoizedPollChoice = React.memo(PollChoice);
MemoizedPollChoice.displayName = "PollChoice";

export default MemoizedPollChoice;
