import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import ThreeDot from "@/assets/icons/three-dot.svg";
import { TitleContainerProps } from "@/utils/types";
import { useThemeContext } from "@/context/ThemeContext";
import PollIcon from "./Polls/PollIcon";
import { memo, useMemo } from "react";

const getRankEmoji = (rank: number) => {
  if (rank === 1) return "🥇";
  if (rank === 2) return "🥈";
  if (rank === 3) return "🥉";
  return rank;
};

const isTop3 = (rank: number) => rank >= 1 && rank <= 3;

const TitleContainer = memo(({
  title,
  pollType,
  openPollSettings,
  rank
}: TitleContainerProps) => {
  const { colors } = useThemeContext();
  const text = colors.text;
  const titleBackground = colors.titleBackground;

  const rankStyle = useMemo(() => {
    if (!rank) return null;
    return { 
      fontSize: 24, 
      color: text, 
      marginRight: isTop3(rank) ? 1 : 6, 
      marginLeft: isTop3(rank) ? -5 : 0 
    };
  }, [rank, text]);

  const containerStyle = useMemo(() => 
    [styles.titleContainer, { backgroundColor: titleBackground }],
    [titleBackground]
  );

  const titleStyle = useMemo(() => 
    [styles.title, { color: text }],
    [text]
  );

  return (
    <View style={containerStyle}>
      {rank ? (
        <Text style={rankStyle}>{getRankEmoji(rank)}</Text>
      ) : (
        <PollIcon pollType={pollType} size={24} />
      )}
      <Text style={titleStyle}>{title}</Text>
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
}, (prevProps, nextProps) => {
  return (
    prevProps.title === nextProps.title &&
    prevProps.pollType === nextProps.pollType &&
    prevProps.rank === nextProps.rank &&
    prevProps.openPollSettings === nextProps.openPollSettings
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
