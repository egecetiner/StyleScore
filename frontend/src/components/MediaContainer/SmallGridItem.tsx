import { memo, useMemo } from "react";
import VideoItem from "./VideoItem";
import { PollType, CompetitionPoll } from "@/utils/types";
import { Image } from "expo-image";

// Use memory cache for better performance
const blurhash = '|rF?hV%2WCj[ayj[a|j[az_NaeWBj@ayfRayfQfQM{M|azj[azf6teleAWj[ayfRazfQfQayj[ayjn%NWFo#aeV}o2aeWCj@ayjkayjibHj]ayjnj]ayj]';

function SmallGridItem({ item, size }: any) {
  let maxIndex = 0;
  if (item.pollType === PollType.Competition && item.votes?.all) {
    // Find the participant with the most votes
    const votes = (item as CompetitionPoll).votes.all;
    const votesCounts = [votes.first || 0, votes.second || 0, votes.third || 0, votes.fourth || 0];
    const maxVotes = Math.max(...votesCounts);
    if (maxVotes > 0) {
      maxIndex = votesCounts.indexOf(maxVotes);
    }
  }
  const media = item.medias[maxIndex] || item.medias[0];
  const containerStyle = useMemo(() => ({ width: size, height: size }), [size]);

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
