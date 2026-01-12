import { View, Text, TouchableOpacity } from "react-native";
import ThreeDot from "@/assets/icons/three-dot.svg";
import { StyleSheet } from "react-native";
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
  const getRankColor = (rank: number, text: string) => {
    if (rank === 1) return "rgba(237,190,26)";
    if (rank === 2) return "rgba(184,184,184)";
    if (rank === 3) return "rgba(230,138,0)";
    return text;
  };
  return (
    <View style={[styles.titleContainer, { backgroundColor: titleBackground }]}>
      {
        rank ? <Text style={{ fontSize: 24, color: getRankColor(rank, text), marginRight: 6 }}>{rank}</Text> : <PollIcon pollType={pollType} size={24} />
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
    fontFamily: "IBMPlexSansBold",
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
