import { memo } from "react";
import VideoItem from "./VideoItem";
import { usePathname } from "expo-router";
import { PollType } from "@/utils/types";
import { Image } from "expo-image";

function SmallGridItem({ item, visibleItemIds, size, pathname }: any) {
  const actualPathName = usePathname();
  const isVisible =
    visibleItemIds?.includes(item.id) && pathname === actualPathName;

  let maxIndex = 0;
  if (item.pollType === PollType.Competition) {
    const maxPopularity = Math.max(...item.popularity);
    maxIndex = item.popularity.indexOf(maxPopularity);
  }
  const media = item.medias[maxIndex];
  if (media.type === "video") {
    return (
      <VideoItem
        uri={media.uri}
        isVisible={isVisible}
        isSmall={true}
        smallStyle={{ width: size, height: size }}
        size={size}
      />
    );
  }

  return (
    <Image
      contentFit="cover"
      style={{ width: size, height: size }}
      source={typeof media.uri === "number" ? media.uri : { uri: media.uri }}
    />
  );
}
export default memo(SmallGridItem);
