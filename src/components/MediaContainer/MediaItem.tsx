import { memo } from "react";
import { View, Text, Animated } from "react-native";
import VideoItem from "./VideoItem";
import { styles } from "./MediaContainer.styles";
import { MediaItemProps } from "@/utils/types";
import { Image } from "expo-image";

function MediaItem({
  media,
  overlayStyle,
  selectedStars,
  currentIndex,
  itemIndex,
  isVisible,
  isStop,
}: MediaItemProps) {
  if (media.type === "video") {
    return (
      <VideoItem
        isStop={isStop}
        uri={media.uri}
        overlayStyle={overlayStyle}
        selectedStars={selectedStars}
        currentIndex={currentIndex}
        itemIndex={itemIndex}
        isVisible={isVisible}
      />
    );
  }
  return (
    <View style={styles.container}>
      <Image
        contentFit="contain"
        style={styles.image}
        source={typeof media.uri === "number" ? media.uri : { uri: media.uri }}
      />
      {(selectedStars as number) > 0 && (
        <Animated.View style={overlayStyle}>
          <Text style={styles.text}>{String(selectedStars)}</Text>
        </Animated.View>
      )}
    </View>
  );
}

export default memo(MediaItem);
