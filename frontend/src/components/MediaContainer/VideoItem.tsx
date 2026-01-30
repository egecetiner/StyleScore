import { useEffect, memo, useRef, useState, useMemo } from "react";
import { View, Text, Dimensions, DimensionValue, Animated, AppState, Platform } from "react-native";
import { styles } from "./MediaContainer.styles";
import { VideoItemProps } from "@/utils/types";
import { useVideoPlayer, VideoView } from "expo-video";
import { useIsFocused } from "@react-navigation/native";
import { Image } from "expo-image";
import { optimizeVideoUrl } from "@/utils/optimizeVideoUrl";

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
        surfaceType: 'textureView',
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

  // CRITICAL FIX: Track if player should be mounted (once visible, stays mounted)
  // This prevents player recreation on scroll which was causing 7000+ requests
  const [shouldMount, setShouldMount] = useState(false);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      setIsAppActive(nextAppState === 'active');
    });

    return () => {
      subscription.remove();
    };
  }, []);

  // shouldPlay controls playback state (play/pause)
  const shouldPlay = isFocused && !isStop && isVisible && itemIndex === currentIndex && isAppActive;

  // Once shouldPlay becomes true, keep player mounted to avoid re-fetching
  // Player will pause when not visible but won't be destroyed
  useEffect(() => {
    if (shouldPlay && !shouldMount) {
      setShouldMount(true);
    }
  }, [shouldPlay, shouldMount]);

  // Optimize Cloudinary video URLs for mobile playback
  const optimizedVideoUri = useMemo(() => optimizeVideoUrl(uri), [uri]);
  // Use original thumbnail logic
  const thumbnailUri = useMemo(() => {
    if (typeof uri !== 'string') return uri;
    return uri.replace(/\.(mp4|mov|avi|mkv)$/i, ".jpg");
  }, [uri]);

  // Pre-calculate and MEMOIZE styles to avoid creating new objects on every render
  // This prevents ActiveVideoPlayer from re-mounting unnecessarily
  const styleCondition = useMemo(() => isSmall
    ? smallStyle ? smallStyle : { width: size, borderRadius: 10, height: size }
    : { width, borderRadius: 0, height: "100%" as DimensionValue },
    [isSmall, smallStyle, size]
  );

  const containerStyle = useMemo(() => isSmall
    ? { width: size, height: size }
    : { width, height: "100%" as DimensionValue },
    [isSmall, size]
  );

  // Memoize video player style to prevent recreation
  const videoPlayerStyle = useMemo(
    () => [styles.video, styleCondition, { backgroundColor: 'transparent' }],
    [styleCondition]
  );

  const thumbnailStyle = useMemo(
    () => [
      styles.video,
      styleCondition,
      { position: 'absolute' }
    ] as any, // Cast to any to avoid ViewStyle/ImageStyle mismatch (overflow property)
    [styleCondition]
  );

  return (
    <View style={containerStyle}>
      <Image
        source={typeof thumbnailUri === 'string' ? { uri: thumbnailUri } : thumbnailUri}
        style={thumbnailStyle}
        contentFit="cover"
        placeholder={{ blurhash }}
        transition={200}
      />
      {/* CRITICAL: Use shouldMount (stable) for mounting, shouldPlay for playback control */}
      {/* Player stays mounted once visible, only play/pause changes - NO MORE RE-FETCHING */}
      {shouldMount && (
        <ActiveVideoPlayer
          uri={optimizedVideoUri}
          isSmall={isSmall}
          shouldPlay={shouldPlay}
          style={videoPlayerStyle}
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