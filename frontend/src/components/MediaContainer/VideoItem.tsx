import { useEffect, memo, useRef, useState, useMemo, useCallback } from "react";
import { View, Text, Dimensions, DimensionValue, AppState, Platform } from "react-native";
import Animated from "react-native-reanimated";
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
 * TikTok-Level VideoPlayer Component - Optimized
 * 
 * Key optimizations:
 * - NO unnecessary state updates
 * - Stable refs for player management
 * - Minimal effect dependencies
 */
const ActiveVideoPlayer = memo(
  function ActiveVideoPlayer({
    uri,
    videoId,
    style,
    isPlaying,
    isFocused,
  }: {
    uri: string | number;
    videoId: string | number;
    style: any;
    isPlaying: boolean;
    isFocused: boolean;
  }) {
    const isPlayerReleased = useRef(false);
    const playerRefs = useVideoPlayerRefsOptional();
    const isRegistered = useRef(false);

    const player = useVideoPlayer(uri, (player) => {
      try {
        player.loop = true;
        player.muted = false;
        player.pause();
      } catch (error) {
        console.warn('Player initialization error:', error);
      }
    });

    // Register player with refs - re-register if was evicted
    useEffect(() => {
      if (!playerRefs || isPlayerReleased.current || !isFocused) {
        if (!isFocused && player) {
          try {
            player.pause();
          } catch (e) { }
        }
        return;
      }

      // Always try to register - registerPlayer handles duplicates
      playerRefs.registerPlayer(videoId, player);
      isRegistered.current = true;

      if (isPlaying && playerRefs.getCurrentPlayingId() === videoId) {
        try {
          player.play();
        } catch (e) { }
      }

      return () => {
        if (isRegistered.current) {
          playerRefs.unregisterPlayer(videoId);
          isRegistered.current = false;
        }
      };
    }, [playerRefs, videoId, player, isFocused]);

    // Handle Play/Pause - also re-register if player was evicted
    useEffect(() => {
      if (isPlayerReleased.current || !player || !playerRefs) return;

      const isCurrentVideo = playerRefs.getCurrentPlayingId() === videoId;

      if (isPlaying && isFocused && isCurrentVideo) {
        // Re-register in case player was evicted while offscreen
        playerRefs.registerPlayer(videoId, player);
        try {
          player.play();
        } catch (e) { }
      } else {
        try {
          player.pause();
        } catch (e) { }
      }
    }, [isPlaying, isFocused, player, playerRefs, videoId]);

    // Cleanup player on unmount
    // Note: expo-video often cleans up the native object before this runs,
    // which is fine - we just catch the error and mark as released
    useEffect(() => {
      return () => {
        if (isPlayerReleased.current) return;
        try {
          player.pause();
          player.replace(null);
          player.release();
        } catch {
          // Native object already cleaned up by expo-video - this is expected
        }
        isPlayerReleased.current = true;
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
  }, (prevProps, nextProps) => {
    return (
      prevProps.uri === nextProps.uri &&
      prevProps.videoId === nextProps.videoId &&
      prevProps.isPlaying === nextProps.isPlaying &&
      prevProps.isFocused === nextProps.isFocused
    );
  });
ActiveVideoPlayer.displayName = 'ActiveVideoPlayer';

function VideoItemComponent({
  uri,
  overlayStyle,
  selectedStars,
  currentIndex,
  itemIndex,
  isSmall,
  size,
  isStop,
  smallStyle,
  videoId,
}: VideoItemProps & { videoId?: string | number }) {
  const isFocused = useIsFocused();
  const [isAppActive, setIsAppActive] = useState(true);
  const [shouldMount, setShouldMount] = useState(false);
  const wasMountedRef = useRef(false);

  // AppState listener - optimized with ref to avoid state updates when unchanged
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      const isActive = nextAppState === 'active';
      setIsAppActive(prev => prev !== isActive ? isActive : prev);
    });

    return () => subscription.remove();
  }, []);

  // Derived values - no state needed
  const isCarouselActive = itemIndex === currentIndex;
  const baseMountCondition = !isStop && isAppActive;
  const shouldPlay = isFocused && baseMountCondition && isCarouselActive && !isSmall;

  // Mount/unmount logic - optimized to minimize state updates
  // Small items should never mount video player - only show thumbnail
  useEffect(() => {
    if (isSmall || !baseMountCondition) {
      if (shouldMount) setShouldMount(false);
      return;
    }

    if (!shouldMount) {
      setShouldMount(true);
      wasMountedRef.current = true;
    }
  }, [isSmall, baseMountCondition, shouldMount]);

  // Memoize expensive computations
  const optimizedVideoUri = useMemo(() => optimizeVideoUrl(uri), [uri]);
  const thumbnailUri = useMemo(() => getVideoThumbnailUrl(uri), [uri]);
  const effectiveVideoId = useMemo(() => videoId ?? `video_${itemIndex}`, [videoId, itemIndex]);

  // Memoize styles - these should be stable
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
    () => [styles.video, styleCondition, { position: 'absolute' }] as any,
    [styleCondition]
  );

  // Memoize overlay render - using Animated.View for Reanimated style support
  const overlayComponent = useMemo(() => {
    // Only render overlay if selectedStars is defined and greater than 0
    if (!selectedStars || (selectedStars as number) <= 0) return null;
    return (
      <Animated.View style={overlayStyle}>
        <Text style={styles.text}>{String(selectedStars)}</Text>
      </Animated.View>
    );
  }, [selectedStars, overlayStyle]);

  return (
    <View style={containerStyle}>
      <Image
        source={typeof thumbnailUri === 'string' ? { uri: thumbnailUri } : thumbnailUri}
        style={thumbnailStyle}
        contentFit="cover"
        placeholder={{ blurhash: BLURHASH }}
        transition={200}
        cachePolicy="memory-disk"
      />
      {shouldMount && (
        <ActiveVideoPlayer
          uri={optimizedVideoUri}
          videoId={effectiveVideoId}
          style={videoPlayerStyle}
          isPlaying={shouldPlay}
          isFocused={isFocused}
        />
      )}
      {overlayComponent}
    </View>
  );
}

// Optimized memo comparison - named function for profiler
const VideoItem = memo(VideoItemComponent, (prevProps, nextProps) => {
  return (
    prevProps.uri === nextProps.uri &&
    prevProps.currentIndex === nextProps.currentIndex &&
    prevProps.itemIndex === nextProps.itemIndex &&
    prevProps.isStop === nextProps.isStop &&
    prevProps.selectedStars === nextProps.selectedStars &&
    prevProps.videoId === nextProps.videoId
  );
});
VideoItem.displayName = 'VideoItem';

export default VideoItem;