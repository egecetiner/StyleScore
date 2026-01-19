import { useEffect, memo, useRef } from "react";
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
  const isPlayerReleased = useRef(false);

  const player = useVideoPlayer(uri, (player) => {
    try {
      player.loop = true;
      player.muted = !!isSmall;
    } catch (error) {
      // Player might be released during initialization
      console.warn('Player initialization error:', error);
    }
  });

  const shouldPlay = isFocused && !isStop && isVisible && itemIndex === currentIndex;

  useEffect(() => {
    if (isPlayerReleased.current) return;

    try {
      if (shouldPlay) {
        player.play();
      } else {
        player.pause();
      }
    } catch (error) {
      // Player was released, mark it and ignore future operations
      isPlayerReleased.current = true;
    }
  }, [shouldPlay, player]);

  useEffect(() => {
    if (isPlayerReleased.current) return;

    try {
      if (isSmall) {
        player.muted = true;
      } else {
        player.muted = false;
      }
    } catch (error) {
      // Player was released, mark it and ignore future operations
      isPlayerReleased.current = true;
    }
  }, [isSmall, player]);

  // Cleanup player on unmount to prevent memory leak
  useEffect(() => {
    return () => {
      if (isPlayerReleased.current) return;

      try {
        player.pause();
        player.release();
        isPlayerReleased.current = true;
      } catch {
        // Player already released, ignore
        isPlayerReleased.current = true;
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

  const shouldRenderVideo = isSmall || (currentIndex === itemIndex);

  return (
    <View style={containerStyle}>
      {shouldRenderVideo ? (
        <VideoView
          player={player}
          style={[styles.video, styleCondition]}
          nativeControls={false}
          contentFit="cover"
        />
      ) : (
        <View style={[styles.video, styleCondition, { backgroundColor: 'black' }]} />
      )}
      {(selectedStars as number) > 0 && (
        <Animated.View style={overlayStyle}>
          <Text style={styles.text}>{String(selectedStars)}</Text>
        </Animated.View>
      )}
    </View>
  );
}

export default memo(VideoItem);
