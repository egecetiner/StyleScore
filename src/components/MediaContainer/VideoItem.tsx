import { useEffect, memo, useRef, useState } from "react";
import { View, Text, Dimensions, Animated, DimensionValue } from "react-native";
import { styles } from "./MediaContainer.styles";
import { VideoItemProps } from "@/utils/types";
import { ResizeMode, Video, Audio } from "expo-av";
import { useAppContext } from "@/context/AppContext";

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
  const video = useRef<Video | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const { isMuted } = useAppContext();

  useEffect(() => {
    const action =
      !isStop && isVisible && itemIndex === currentIndex
        ? "playAsync"
        : "pauseAsync";
    if (isLoaded) {
      video.current?.[action]?.();
    }
  }, [isVisible, itemIndex, currentIndex, isLoaded, isStop]);

  useEffect(() => {
    (async () => {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
      });
    })();
  }, []);

  const styleCondition = isSmall
    ? smallStyle ? smallStyle :{ width: size, borderRadius: 10, height: size }
    : { width, borderRadius: 0, height: "100%" as DimensionValue };

  return (
    <View style={{ width: size, height: size }}>
      <Video
        ref={video}
        style={[styles.video, styleCondition]}
        source={{ uri }}
        useNativeControls={false}
        resizeMode={ResizeMode.COVER}
        isLooping
        isMuted={isSmall || isMuted}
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
