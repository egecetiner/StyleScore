import { memo } from "react";
import { Image} from "react-native";
import VideoItem from "./VideoItem";
import { styles } from "./MediaContainer.styles";
import { MediaItemProps } from "@/utils/types";

function SmallMediaItem({ media, isVisible, size }: MediaItemProps) {
  if (media.type === "video") {
    return <VideoItem uri={media.uri} isVisible={isVisible} isSmall={true} size={size} />;
  }

  return (
    <Image
      style={[styles.smallImage, {width: size, height: size}]}
      source={typeof media.uri === "number" ? media.uri : { uri: media.uri }}
    />
  );
}
export default memo(SmallMediaItem);
