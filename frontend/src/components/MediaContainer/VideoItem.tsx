import { useEffect, memo, useRef, useState, useMemo } from "react";
import { View, Text, Dimensions, DimensionValue, Animated, AppState, Platform } from "react-native";
import { styles } from "./MediaContainer.styles";
import { VideoItemProps } from "@/utils/types";
import { useVideoPlayer, VideoView } from "expo-video";
import { useIsFocused } from "@react-navigation/native";
import { Image } from "expo-image";
import { optimizeVideoUrl, getVideoThumbnailUrl } from "@/utils/optimizeVideoUrl";
import { BLURHASH } from "@/utils/constants/basicConstants";
import { useVideoPlayerRefsOptional } from "@/context/VideoVisibilityContext";

const { width } = Dimensions.get("window");

/**
 * TikTok-Level VideoPlayer Component
 * 
 * Key differences from before:
 * - NO useState for visibility
 * - Player registered with refs context
 * - Parent controls play/pause directly via refs
 * - Result: ZERO re-renders on scroll = 60 FPS
 */
const ActiveVideoPlayer = memo(({
  uri,
  videoId,
  style,
  isPlaying,
  isFocused, // Add isFocused prop
}: {
  uri: string | number;
  videoId: string | number;
  style: any;
  isPlaying: boolean;
  isFocused: boolean;
}) => {
  const isPlayerReleased = useRef(false);
  const playerRefs = useVideoPlayerRefsOptional();

  const player = useVideoPlayer(uri, (player) => {
    try {
      player.loop = true;
      player.muted = false; // TESTING: Sound enabled
      player.pause(); // Start paused - parent will control
    } catch (error) {
      console.warn('Player initialization error:', error);
    }
  });

  // Register player with refs - only when screen is focused
  useEffect(() => {
    if (!playerRefs || isPlayerReleased.current) return;

    // Only register if screen is focused
    if (!isFocused) {
      // Make sure player is paused when not focused
      try {
        player.pause();
      } catch (e) {
        // Player might not be ready
      }
      return;
    }

    playerRefs.registerPlayer(videoId, player);

    // Auto-play if this is the current playing video
    if (isPlaying && playerRefs.getCurrentPlayingId() === videoId) {
      try {
        player.play();
      } catch (e) {
        // Player might not be ready
      }
    }

    return () => {
      playerRefs.unregisterPlayer(videoId);
    };
  }, [playerRefs, videoId, player, isPlaying, isFocused]);

  // Handle focus changes - pause when screen loses focus
  useEffect(() => {
    if (isPlayerReleased.current) return;

    if (!isFocused) {
      try {
        player.pause();
      } catch (e) {
        // Player might be released
      }
    }
  }, [isFocused, player]);

  // Handle Play/Pause based on isPlaying prop
  // Tab focus is handled at parent level (Polls/index.tsx)
  // This effect handles carousel changes within a poll
  useEffect(() => {
    if (isPlayerReleased.current) return;

    if (!isPlaying || !isFocused) {
      try {
        player.pause();
      } catch (e) {
        // Player might be released
      }
    }
    // Note: play is handled by parent via playVideo/setCurrentPlaying
  }, [isPlaying, isFocused, player]);

  // Cleanup player on unmount
useEffect(() => {
    return () => {
      if (isPlayerReleased.current) return;
      try {
        player.pause();
        // Use replaceAsync for iOS to avoid UI freeze
        if (typeof player.replaceAsync === 'function') {
          player.replaceAsync(null).finally(() => {
            player.release();
            isPlayerReleased.current = true;
          });
        } else {
          player.replace(null);
          player.release();
          isPlayerReleased.current = true;
        }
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
  smallStyle,
  videoId, // Poll/item ID for registry
}: VideoItemProps & { videoId?: string | number }) {
  const isFocused = useIsFocused();
  const [isAppActive, setIsAppActive] = useState(AppState.currentState === 'active');

  // Track if this video was ever mounted (for quick re-mount decision)
  const wasMountedRef = useRef(false);
  // Track if player should be mounted
  const [shouldMount, setShouldMount] = useState(false);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      setIsAppActive(nextAppState === 'active');
    });

    return () => {
      subscription.remove();
    };
  }, []);

  // Carousel active: this video is the currently visible one in carousel
  const isCarouselActive = itemIndex === currentIndex;

  // Base condition: Video MUST be unmounted if these are false (app background, stopped, or not visible in list)
  const baseMountCondition = !isStop && isVisible && isAppActive;

  // Determine if video SHOULD PLAY (immediate pause/play)
  const shouldPlay = isFocused && baseMountCondition && isCarouselActive;

  // Mount/unmount logic - Keep mounted when tab loses focus (only pause)
  useEffect(() => {
    // 1. If base condition fails (app background etc), unmount immediately
    if (!baseMountCondition) {
      if (shouldMount) setShouldMount(false);
      return;
    }

    // 2. Mount if base condition is met (don't unmount on tab change)
    if (!shouldMount) {
      setShouldMount(true);
      wasMountedRef.current = true;
    }
  }, [baseMountCondition, shouldMount]);

  // Optimize Cloudinary video URLs for mobile playback
  const optimizedVideoUri = useMemo(() => optimizeVideoUrl(uri), [uri]);
  const thumbnailUri = useMemo(() => getVideoThumbnailUrl(uri), [uri]);

  // Generate video ID if not provided - use media ID for scroll-based control
  // Each carousel item has its own unique videoId (media.id) for independent control
  const effectiveVideoId = useMemo(() => {
    return videoId ?? `video_${itemIndex}`;
  }, [videoId, itemIndex]);

  // Pre-calculate and MEMOIZE styles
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

  const videoPlayerStyle = useMemo(
    () => [styles.video, styleCondition, { backgroundColor: 'transparent' }],
    [styleCondition]
  );

  const thumbnailStyle = useMemo(
    () => [
      styles.video,
      styleCondition,
      { position: 'absolute' }
    ] as any,
    [styleCondition]
  );

  return (
    <View style={containerStyle}>
      <Image
        source={typeof thumbnailUri === 'string' ? { uri: thumbnailUri } : thumbnailUri}
        style={thumbnailStyle}
        contentFit="cover"
        placeholder={{ blurhash: BLURHASH }}
        transition={200}
      />
      {/* Player stays mounted once visible, parent controls play/pause via refs */}
      {shouldMount && (
        <ActiveVideoPlayer
          uri={optimizedVideoUri}
          videoId={effectiveVideoId}
          style={videoPlayerStyle}
          isPlaying={shouldPlay}
          isFocused={isFocused}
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