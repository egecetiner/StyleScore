import { memo, useMemo } from "react";
import VideoItem from "./VideoItem";
import { PollType } from "@/utils/types";
import { Image } from "expo-image";

function SmallGridItem({ item, size }: any) {
  let maxIndex = 0;
  if (item.pollType === PollType.Competition) {
    const maxPopularity = Math.max(...item.popularity);
    maxIndex = item.popularity.indexOf(maxPopularity);
  }
  const media = item.medias[maxIndex];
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
    />
  );
}
export default memo(SmallGridItem);
