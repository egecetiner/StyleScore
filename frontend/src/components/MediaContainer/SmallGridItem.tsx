import { memo, useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import VideoItem from "./VideoItem";
import { PollType, CompetitionPoll } from "@/utils/types";
import { Image } from "expo-image";
import EvilIcons from "@expo/vector-icons/EvilIcons";
import { useTranslation } from "react-i18next";
import { optimizePollImageUrl } from "@/utils/optimizeImageUrl";
import { BLURHASH } from "@/utils/constants/basicConstants";

function SmallGridItem({ item, size, width, height }: any) {
  const { t } = useTranslation();

  // Use width/height if provided, otherwise fallback to size
  const itemWidth = width ?? size;
  const itemHeight = height ?? size;

  let maxIndex = 0;
  if (item.pollType === PollType.Competition && item.votes) {
    // Find the participant with the highest score
    const poll = item as CompetitionPoll;
    const choiceKeys = ["choice0", "choice1", "choice2", "choice3"] as const;

    // Calculate score for each choice (Borda count: 4, 3, 2, 1)
    const scores = choiceKeys.map(key => {
      const choiceData = poll.votes[key]?.all;
      // Handle case where 'all' is a number (total points) vs object with placement breakdown
      if (typeof choiceData === 'number') {
        return choiceData;
      }
      // Type assertion needed because TypeScript can't narrow the union type properly
      const stats = (choiceData as { first: number; second: number; third: number; fourth: number } | undefined)
        || { first: 0, second: 0, third: 0, fourth: 0 };
      return (stats.first * 4) + (stats.second * 3) + (stats.third * 2) + (stats.fourth * 1);
    });

    const maxScore = Math.max(...scores);
    if (maxScore > 0) {
      maxIndex = scores.indexOf(maxScore);
    }
  }
  const media = item.medias[maxIndex] || item.medias[0];
  const containerStyle = useMemo(() => ({ width: itemWidth, height: itemHeight }), [itemWidth, itemHeight]);

  // Check if this is a competition poll that's still waiting for participants
  const isAccumulatingCompetition = item.pollType === PollType.Competition && !item.isReady;
  const participantCount = item.medias?.length || 0;

  if (!media) return null;

  const renderContent = () => {
    if (media.type === "video") {
      return (
        <VideoItem
          uri={media.uri}
          isSmall={true}
          smallStyle={containerStyle}
          size={itemWidth}
        />
      );
    }

    return (
      <Image
        contentFit="cover"
        style={containerStyle}
        source={typeof media.uri === "number" ? media.uri : { uri: optimizePollImageUrl(media.uri) }}
        placeholder={{ blurhash: BLURHASH }}
        cachePolicy="disk"
        recyclingKey={media.uri}
      />
    );
  };

  // If competition is still accumulating, show overlay
  if (isAccumulatingCompetition) {
    return (
      <View style={containerStyle}>
        {renderContent()}
        <View style={styles.accumulatingOverlay}>
          <EvilIcons name="clock" size={28} color="white" />
          <Text style={styles.accumulatingText}>{participantCount}/4</Text>
          <Text style={styles.waitingText}>{t("competitionWaiting")}</Text>
        </View>
      </View>
    );
  }

  return renderContent();
}

const styles = StyleSheet.create({
  accumulatingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    justifyContent: "center",
    alignItems: "center",
    gap: 4,
  },
  accumulatingText: {
    color: "white",
    fontSize: 16,
    fontFamily: "ibmplexsans-semibold",
  },
  waitingText: {
    color: "white",
    fontSize: 10,
    fontFamily: "ibmplexsans-regular",
    textAlign: "center",
    paddingHorizontal: 4,
  },
});

export default memo(SmallGridItem);

