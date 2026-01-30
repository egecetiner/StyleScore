import { memo, useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import VideoItem from "./VideoItem";
import { PollType, CompetitionPoll } from "@/utils/types";
import { Image } from "expo-image";
import EvilIcons from "@expo/vector-icons/EvilIcons";
import { useTranslation } from "react-i18next";
import { optimizePollImageUrl } from "@/utils/optimizeImageUrl";

// Use memory cache for better performance
const blurhash = '|rF?hV%2WCj[ayj[a|j[az_NaeWBj@ayfRayfQfQM{M|azj[azf6teleAWj[ayfRazfQfQayj[ayjn%NWFo#aeV}o2aeWCj@ayjkayjibHj]ayjnj]ayj]';

function SmallGridItem({ item, size }: any) {
  const { t } = useTranslation();
  let maxIndex = 0;
  if (item.pollType === PollType.Competition && item.votes) {
    // Find the participant with the highest score
    const poll = item as CompetitionPoll;
    const choiceKeys = ["choice0", "choice1", "choice2", "choice3"] as const;

    // Calculate score for each choice (Borda count: 4, 3, 2, 1)
    const scores = choiceKeys.map(key => {
      const stats = poll.votes[key]?.all || { first: 0, second: 0, third: 0, fourth: 0 };
      return (stats.first * 4) + (stats.second * 3) + (stats.third * 2) + (stats.fourth * 1);
    });

    const maxScore = Math.max(...scores);
    if (maxScore > 0) {
      maxIndex = scores.indexOf(maxScore);
    }
  }
  const media = item.medias[maxIndex] || item.medias[0];
  const containerStyle = useMemo(() => ({ width: size, height: size }), [size]);

  // Check if this is a competition poll that's still waiting for participants
  const isAccumulatingCompetition = item.pollType === PollType.Competition && !item.isReady;
  const participantCount = item.medias?.length || 0;

  if (!media) return null;

  const renderContent = () => {
    if (media.type === "video") {
      return (
        <VideoItem
          uri={media.uri}
          isVisible={false}
          isSmall={true}
          smallStyle={containerStyle}
          size={size}
        />
      );
    }

    return (
      <Image
        contentFit="cover"
        style={containerStyle}
        source={typeof media.uri === "number" ? media.uri : { uri: optimizePollImageUrl(media.uri) }}
        placeholder={{ blurhash }}
        cachePolicy="memory-disk"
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

