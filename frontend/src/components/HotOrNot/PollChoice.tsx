import { Animated, View, Text, TouchableOpacity } from "react-native";
import { styles } from "./HotOrNot.styles";
import { HotOrNotEnums, HotOrNotPollChoiceTypes } from "../../utils/types";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useThemeColor } from "@/hooks/useThemeColor";
import i18n from "@/i18n";
import { useTranslation } from "react-i18next";

const PollChoice = ({
  type,
  icon: Icon,
  positionAnim,
  percentage,
  isVoted,
  handleVote,
  votedChoice
}: HotOrNotPollChoiceTypes) => {
  const { t } = useTranslation();
  // votedChoice is the type that was voted (HOT or NOT)
  const [isSelected, setIsSelected] = useState(() => votedChoice === type);
  const [isPressing, setIsPressing] = useState(false);
  const text = useThemeColor("text");
  const pollChoiceBackground = useThemeColor("pollChoiceBackground");
  const hotLayout = useThemeColor("hotLayoutColor");
  const currentLanguage = i18n.language;

  // Sync isSelected with votedChoice prop when it changes (FlashList recycling fix)
  useEffect(() => {
    setIsSelected(votedChoice === type);
  }, [votedChoice, type]);

  const containerStyleCondition = useMemo(
    () => ({
      borderWidth: isSelected || isPressing ? 1 : 0,
      borderColor: text,
      marginTop: type === HotOrNotEnums.HOT ? 16 : 12,
    }),
    [type, isPressing, isSelected, text]
  );

  const layoutCondition = useMemo(
    () => ({
      right: positionAnim,
      borderTopRightRadius: percentage === "100" ? 10 : 0,
      borderBottomRightRadius: percentage === "100" ? 10 : 0,
    }),
    [positionAnim, percentage]
  );

  const handleVoteAgain = useCallback(() => {
    setIsSelected(true);
    handleVote && handleVote();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handleVote]);

  let choiceText = type === HotOrNotEnums.HOT ? t("hot") : t("not");

  return (
    <TouchableOpacity
      activeOpacity={1}
      onPressIn={() => setIsPressing(true)}
      onPressOut={() => setIsPressing(false)}
      disabled={isVoted}
      onPress={handleVoteAgain}
      style={[
        styles.pollChoiceContainer,
        containerStyleCondition,
        { backgroundColor: pollChoiceBackground },
      ]}
    >
      {isVoted && (
        <Animated.View
          style={[
            styles.layoutHot,
            { backgroundColor: hotLayout },
            layoutCondition,
            // Height is separate to not interfere with animation
            { height: isSelected ? 38 : 40 },
          ]}
        />
      )}
      <View
        style={[
          styles.pollChoiceContent,
          { marginLeft: type === HotOrNotEnums.NOT ? 2 : undefined },
        ]}
      >
        <Icon
          width={type === HotOrNotEnums.NOT ? 18 : 20}
          height={type === HotOrNotEnums.NOT ? 18 : 20}
        />
        <Text style={[styles.pollChoiceText, { color: text }]}>
          {choiceText}
        </Text>
      </View>
      {isVoted && (
        <Text style={[styles.percentageText, { color: text }]}>
          {currentLanguage === "tr-TR" ? `%${percentage ?? "0"}` : `${percentage ?? "0"}%`}
        </Text>
      )}
    </TouchableOpacity>
  );
};

const MemoizedPollChoice = React.memo(PollChoice);
MemoizedPollChoice.displayName = "PollChoice";

export default MemoizedPollChoice;
