import React, { memo } from "react";
import { View, Image, Text, Animated } from "react-native";
import VideoItem from "./VideoItem";
import { styles } from "./MediaContainer.styles";
import { MediaItemProps } from "@/utils/types";

function SmallMediaItem({ media, isVisible }: MediaItemProps) {
  if (media.type === "video") {
    return <VideoItem uri={media.uri} isVisible={isVisible} isSmall={true} />;
  }

  return (
    <Image
      style={styles.smallImage}
      source={typeof media.uri === "number" ? media.uri : { uri: media.uri }}
    />
  );
}
export default memo(SmallMediaItem);
