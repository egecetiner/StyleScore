import { memo, useMemo } from "react";
import VideoItem from "./VideoItem";
import { PollType, CompetitionPoll } from "@/utils/types";
import { Image } from "expo-image";

// Use memory cache for better performance
const blurhash = '|rF?hV%2WCj[ayj[a|j[az_NaeWBj@ayfRayfQfQM{M|azj[azf6teleAWj[ayfRazfQfQayj[ayjn%NWFo#aeV}o2aeWCj@ayjkayjibHj]ayjnj]ayj]';

function SmallGridItem({ item, size }: any) {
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

  if (!media) return null;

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
      source={typeof media.uri === "number" ? media.uri : { uri: media.uri }}
      placeholder={{ blurhash }}
      cachePolicy="memory-disk"
      recyclingKey={media.uri}
    />
  );
}
export default memo(SmallGridItem);
