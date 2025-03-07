import { useEffect, memo, useRef } from "react";
import { View, Text, Dimensions, Animated, DimensionValue } from "react-native";
import { styles } from "./MediaContainer.styles";
import { VideoItemProps } from "@/utils/types";
import { usePathname } from "expo-router";
import { ResizeMode, Video } from "expo-av";

const { width } = Dimensions.get("window");

function VideoItem({
  uri,
  overlayStyle,
  selectedStars,
  currentIndex,
  itemIndex,
  isVisible,
  isSmall,
}: VideoItemProps) {
  const video = useRef<Video | null>(null); 
  const pathname = usePathname();

  useEffect(() => {
    video.current?.pauseAsync();
  }, [pathname]);

  useEffect(() => {
    const action =
      isVisible && itemIndex === currentIndex ? "playAsync" : "pauseAsync";
    video.current?.[action]?.();
  }, [isVisible, itemIndex, currentIndex]);

  const styleCondition = isSmall
    ? { width: 75, borderRadius: 10, height: 75 }
    : { width, borderRadius: 0, height: "100%" as DimensionValue };

  return (
    <View style={{ flex: 1 }}>
      <Video
        ref={video}
        style={[styles.video, styleCondition]}
        source={{ uri }}
        useNativeControls={false}
        resizeMode={ResizeMode.COVER}
        isLooping
        isMuted={isSmall}
      />
      { selectedStars as number > 0 && (
        <Animated.View style={overlayStyle}>
          <Text style={styles.text}>{String(selectedStars)}</Text>
        </Animated.View>
      )}
    </View>
  );
}

export default memo(VideoItem);
