import { useEffect, memo } from "react";
import { View, Text, Dimensions, Animated, DimensionValue } from "react-native";
import { styles } from "./MediaContainer.styles";
import { VideoItemProps } from "@/utils/types";
import { useVideoPlayer, VideoView } from "expo-video";
import { useIsFocused } from "@react-navigation/native";

const { width } = Dimensions.get("window");

function VideoItem({
  uri,
  overlayStyle,
  selectedStars,
  currentIndex,
  itemIndex,
  isVisible,
  isSmall,
  size,
  isStop,
  smallStyle
}: VideoItemProps) {
  // VideoPlayer instance
  const player = useVideoPlayer(uri, (player) => {
    player.loop = true;
  });

  const isFocused = useIsFocused();

  const shouldPlay = isFocused && !isStop && isVisible && itemIndex === currentIndex;
  useEffect(() => {
    if (shouldPlay) {
      player.play();
    } else {
      player.pause();
    }
  }, [shouldPlay, player]);

  const styleCondition = isSmall
    ? smallStyle ? smallStyle : { width: size, borderRadius: 10, height: size }
    : { width, borderRadius: 0, height: "100%" as DimensionValue };

  return (
    <View style={{ width: size, height: size }}>
      <VideoView
        player={player}
        style={[styles.video, styleCondition]}
        nativeControls={false}
        contentFit="cover"
      />
      {(selectedStars as number) > 0 && (
        <Animated.View style={overlayStyle}>
          <Text style={styles.text}>{String(selectedStars)}</Text>
        </Animated.View>
      )}
    </View>
  );
}

export default memo(VideoItem);
