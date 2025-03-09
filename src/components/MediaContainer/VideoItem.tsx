import { useEffect, memo, useRef, useState } from "react";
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
  size,
}: VideoItemProps) {
  const video = useRef<Video | null>(null);
  const pathname = usePathname();
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    video.current?.pauseAsync();
  }, [pathname]);

  useEffect(() => {
    const action =
      isVisible && itemIndex === currentIndex ? "playAsync" : "pauseAsync";
    if (isLoaded) {
      video.current?.[action]?.();
    }
  }, [isVisible, itemIndex, currentIndex, isLoaded]);

  const styleCondition = isSmall
    ? { width: size, borderRadius: 10, height: size }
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
        onLoad={() => setIsLoaded(true)} 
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
