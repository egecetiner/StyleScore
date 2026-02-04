import { Animated, View, Text, TouchableOpacity } from "react-native";
import { styles } from "./HotOrNot.styles";
import { HotOrNotEnums, HotOrNotPollChoiceTypes } from "../../utils/types";
import React, { useCallback, useEffect, useMemo, useState, memo } from "react";
import { useThemeColor } from "@/hooks/useThemeColor";
import i18n from "@/i18n";
import { useTranslation } from "react-i18next";

// Memoized icon wrapper to prevent unnecessary re-renders
const ChoiceIcon = memo(({
  Icon,
  isNot
}: {
  Icon: React.ComponentType<any>;
  isNot: boolean;
}) => (
  <Icon
    width={isNot ? 18 : 20}
    height={isNot ? 18 : 20}
  />
));

ChoiceIcon.displayName = "ChoiceIcon";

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
  const text = useThemeColor("text");
  const pollChoiceBackground = useThemeColor("pollChoiceBackground");
  const hotLayout = useThemeColor("hotLayoutColor");

  // Cache type check
  const isNot = type === HotOrNotEnums.NOT;
  const isHot = type === HotOrNotEnums.HOT;

  // Sync isSelected with votedChoice prop when it changes (FlashList recycling fix)
  useEffect(() => {
    setIsSelected(votedChoice === type);
  }, [votedChoice, type]);

  // Memoize container style
  const containerStyle = useMemo(
    () => [
      styles.pollChoiceContainer,
      {
        borderWidth: isSelected ? 1 : 0,
        borderColor: text,
        marginTop: isHot ? 16 : 12,
        backgroundColor: pollChoiceBackground,
      },
    ],
    [isSelected, text, isHot, pollChoiceBackground]
  );

  // Memoize layout animation style - only recalculate when needed
  const layoutStyle = useMemo(
    () => [
      styles.layoutHot,
      {
        backgroundColor: hotLayout,
        right: positionAnim,
        borderTopRightRadius: percentage === "100" ? 10 : 0,
        borderBottomRightRadius: percentage === "100" ? 10 : 0,
        height: isSelected ? 38 : 40,
      },
    ],
    [hotLayout, positionAnim, percentage, isSelected]
  );

  // Memoize content style
  const contentStyle = useMemo(
    () => [
      styles.pollChoiceContent,
      isNot ? { marginLeft: 2 } : undefined,
    ],
    [isNot]
  );

  // Memoize text styles
  const choiceTextStyle = useMemo(
    () => [styles.pollChoiceText, { color: text }],
    [text]
  );

  const percentageTextStyle = useMemo(
    () => [styles.percentageText, { color: text }],
    [text]
  );

  const handleVoteAgain = useCallback(() => {
    setIsSelected(true);
    handleVote && handleVote();
  }, [handleVote]);

  // Memoize choice text
  const choiceText = useMemo(
    () => isHot ? t("hot") : t("not"),
    [isHot, t]
  );

  // Memoize percentage display
  const percentageDisplay = useMemo(() => {
    const currentLanguage = i18n.language;
    return currentLanguage === "tr-TR" ? `%${percentage ?? "0"}` : `${percentage ?? "0"}%`;
  }, [percentage]);

  return (
    <TouchableOpacity
      activeOpacity={1}
      disabled={isVoted}
      onPress={handleVoteAgain}
      style={containerStyle}
    >
      {isVoted && (
        <Animated.View style={layoutStyle} />
      )}
      <View style={contentStyle}>
        <ChoiceIcon Icon={Icon} isNot={isNot} />
        <Text style={choiceTextStyle}>
          {choiceText}
        </Text>
      </View>
      {isVoted && (
        <Text style={percentageTextStyle}>
          {percentageDisplay}
        </Text>
      )}
    </TouchableOpacity>
  );
};

const MemoizedPollChoice = memo(PollChoice, (prevProps, nextProps) => {
  return (
    prevProps.type === nextProps.type &&
    prevProps.percentage === nextProps.percentage &&
    prevProps.isVoted === nextProps.isVoted &&
    prevProps.votedChoice === nextProps.votedChoice &&
    prevProps.handleVote === nextProps.handleVote &&
    prevProps.positionAnim === nextProps.positionAnim
  );
});

MemoizedPollChoice.displayName = "PollChoice";

export default MemoizedPollChoice;

