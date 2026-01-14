import { useEffect, memo } from "react";
import { View, Text, Dimensions, DimensionValue, Animated } from "react-native";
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
  isVisible = true,
  isSmall,
  size,
  isStop,
  smallStyle
}: VideoItemProps) {
  const isFocused = useIsFocused();
  const player = useVideoPlayer(uri, (player) => {
    player.loop = true;
    player.muted = !!isSmall;
  });

  const shouldPlay = isFocused && !isStop && isVisible && itemIndex === currentIndex;

  useEffect(() => {
    if (shouldPlay) {
      player.play();
    } else {
      player.pause();
    }
  }, [shouldPlay, player]);

  useEffect(() => {
    if (isSmall) {
      player.muted = true;
    } else {
      player.muted = false;
    }
  }, [isSmall, player]);

  // Cleanup player on unmount to prevent memory leak
  useEffect(() => {
    return () => {
      try {
        player.pause();
      } catch (error) {
        // Player already released, ignore
      }
    };
  }, [player]);

  // Pre-calculate styles to avoid inline style objects
  const styleCondition = isSmall
    ? smallStyle ? smallStyle : { width: size, borderRadius: 10, height: size }
    : { width, borderRadius: 0, height: "100%" as DimensionValue };

  const containerStyle = isSmall
    ? { width: size, height: size }
    : { width, height: "100%" as DimensionValue };

  return (
    <View style={containerStyle}>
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
