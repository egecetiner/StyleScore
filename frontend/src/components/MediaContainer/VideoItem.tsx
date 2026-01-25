import { useEffect, memo, useRef, useState } from "react";
import { View, Text, Dimensions, DimensionValue, Animated, AppState, Platform } from "react-native";
import { styles } from "./MediaContainer.styles";
import { VideoItemProps } from "@/utils/types";
import { useVideoPlayer, VideoView } from "expo-video";
import { useIsFocused } from "@react-navigation/native";
import { Image } from "expo-image";

const { width } = Dimensions.get("window");

// Blurhash placeholder for better UX
const blurhash = '|rF?hV%2WCj[ayj[a|j[az_NaeWBj@ayfRayfQfQM{M|azj[azf6teleAWj[ayfRazfQfQayj[ayjn%NWFo#aeV}o2aeWCj@ayjkayjibHj]ayjnj]ayj]';

// Sub-component to handle active player lifecycle
// This only mounts (and creates a player) when the video is actually visible
const ActiveVideoPlayer = memo(({
  uri,
  isSmall,
  shouldPlay,
  style
}: {
  uri: string | number;
  isSmall?: boolean;
  shouldPlay: boolean;
  style: any;
}) => {
  const isPlayerReleased = useRef(false);

  const player = useVideoPlayer(uri, (player) => {
    try {
      player.loop = true;
      player.muted = !!isSmall;
    } catch (error) {
      console.warn('Player initialization error:', error);
    }
  });

  useEffect(() => {
    if (isPlayerReleased.current) return;

    try {
      if (shouldPlay) {
        player.play();
      } else {
        player.pause();
      }
    } catch (error) {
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
      isPlayerReleased.current = true;
    }
  }, [isSmall, player]);

  // Cleanup player on unmount
  useEffect(() => {
    return () => {
      if (isPlayerReleased.current) return;
      try {
        player.pause();
        player.release();
        isPlayerReleased.current = true;
      } catch {
        isPlayerReleased.current = true;
      }
    };
  }, [player]);

  return (
    <VideoView
      player={player}
      style={style}
      nativeControls={false}
      contentFit="cover"
      allowsPictureInPicture={false}
      startsPictureInPictureAutomatically={false}
      // Hibrit yaklaşım: Small itemlarda textureView (z-ordering fix)
      // Büyük itemlarda surfaceView (daha performanslı, power efficient)
      {...(Platform.OS === 'android' && {
        surfaceType: isSmall ? 'textureView' : 'surfaceView',
        useExoShutter: false,
      })}
    />
  );
});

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
  const [isAppActive, setIsAppActive] = useState(AppState.currentState === 'active');

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      setIsAppActive(nextAppState === 'active');
    });

    return () => {
      subscription.remove();
    };
  }, []);

  const shouldPlay = isFocused && !isStop && isVisible && itemIndex === currentIndex && isAppActive;

  // Pre-calculate styles to avoid inline style objects
  const styleCondition = isSmall
    ? smallStyle ? smallStyle : { width: size, borderRadius: 10, height: size }
    : { width, borderRadius: 0, height: "100%" as DimensionValue };

  const containerStyle = isSmall
    ? { width: size, height: size }
    : { width, height: "100%" as DimensionValue };

  // INSTAGRAM-STYLE APPROACH: Keep video players mounted to preserve position
  // Mount the player if it's the current carousel item (or small view)
  // The player will be paused via shouldPlay when not visible, but stays mounted
  // This preserves video position when scrolling back to a previously viewed item
  // Note: This uses more memory but provides better UX for nearby items
  const shouldRenderVideo = isSmall || (currentIndex === itemIndex);

  return (
    <View style={containerStyle}>
      {shouldRenderVideo ? (
        <ActiveVideoPlayer
          uri={uri}
          isSmall={isSmall}
          shouldPlay={shouldPlay}
          style={[styles.video, styleCondition]}
        />
      ) : (
        <Image
          source={typeof uri === 'string' ? { uri: uri.replace(/\.(mp4|mov|avi|mkv)$/i, ".jpg") } : uri}
          style={[styles.video, styleCondition]}
          contentFit="cover"
          placeholder={{ blurhash }}
          transition={200}
        />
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