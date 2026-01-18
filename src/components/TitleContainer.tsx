import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import ThreeDot from "@/assets/icons/three-dot.svg";
import { TitleContainerProps } from "@/utils/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import PollIcon from "./Polls/PollIcon";
import { memo } from "react";

const TitleContainer = memo(({
  title,
  pollType,
  openPollSettings,
  rank
}: TitleContainerProps) => {
  const text = useThemeColor("text");
  const titleBackground = useThemeColor("titleBackground");

  const isTop3 = (rank: number) => rank >= 1 && rank <= 3;
  const getMargin = (rank: number) => (isTop3(rank) ? -5 : 0);
  const getMarginRight = (rank: number) => (isTop3(rank) ? 1 : 6);

  const getRankEmoji = (rank: number) => {
    if (rank === 1) return "🥇";
    if (rank === 2) return "🥈";
    if (rank === 3) return "🥉";
    return rank
  };
  return (
    <View style={[styles.titleContainer, { backgroundColor: titleBackground }]}>
      {
        rank ? <Text style={{ fontSize: 24, color: text, marginRight: getMarginRight(rank), marginLeft: getMargin(rank) }}>{getRankEmoji(rank)}</Text> : <PollIcon pollType={pollType} size={24} />
      }

      <Text style={[styles.title, { color: text }]}>{title}</Text>
      <TouchableOpacity
        activeOpacity={1}
        disabled={!openPollSettings}
        onPress={openPollSettings}
        style={styles.threeDotContainer}
      >
        <ThreeDot color={text} />
      </TouchableOpacity>
    </View>
  );
});

TitleContainer.displayName = "TitleContainer";

export default TitleContainer;

const styles = StyleSheet.create({
  titleContainer: {
    paddingLeft: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  title: {
    paddingVertical: 9,
    fontSize: 16,
    fontWeight: "bold",
    flex: 1,
    marginLeft: 12,
    fontFamily: "ibmplexsans-bold",
  },
  threeDotContainer: {
    height: "100%",
    paddingRight: 16,
    paddingLeft: 12,
    paddingVertical: 9,
    maxHeight: 42,
    justifyContent: "center",
  },
});
