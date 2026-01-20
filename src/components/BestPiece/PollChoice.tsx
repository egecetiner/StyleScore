import React, { useCallback, useMemo, useState } from "react";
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
  const [pressChoice, setPressChoice] = useState<undefined | number>(votedChoice);
  const [isPressing, setIsPressing] = useState(false);
  const currentLanguage = i18n.language;
  const layoutCondition = useMemo(() => {
    const borderRadius = percentage === "100" ? 10 : 0;
    return {
      height: pressChoice === index ? 38 : 40,
      right: positionAnim,
      borderTopRightRadius: borderRadius,
      borderBottomRightRadius: borderRadius,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [positionAnim, percentage]);

  const textColor = useThemeColor("text");
  const pollChoiceBackground = useThemeColor("pollChoiceBackground");
  const bestLayout = useThemeColor("bestLayoutColor");

  const handleVoteAgain = useCallback(() => {
    setPressChoice(index);
    handleVote && handleVote(index);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handleVote]);

  const containerStyleCondition = useMemo(
    () => ({
      borderWidth: pressChoice === index || isPressing ? 1 : 0,
      borderColor: textColor,
    }),
    [index, isPressing, pressChoice, textColor]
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
          ]}
        />
      )}
      <Text style={[styles.pollChoiceText, { color: textColor }]}>{text}</Text>
      {isVoted && (
        <Text style={[styles.percentageText, { color: textColor }]}>
          {currentLanguage === "tr-TR" ? `%${percentage}` : `${percentage}%`}
        </Text>
      )}
    </TouchableOpacity>
  );
};

PollChoice.displayName = "PollChoice";

export default React.memo(PollChoice);
