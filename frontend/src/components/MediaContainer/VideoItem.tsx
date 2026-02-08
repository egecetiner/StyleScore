import { useEffect, memo, useRef, useState, useMemo, useCallback } from "react";
import { View, Text, Dimensions, DimensionValue, AppState, Platform } from "react-native";
import Animated, { useSharedValue, useAnimatedStyle, withTiming, Easing } from "react-native-reanimated";
import { styles } from "./MediaContainer.styles";
import { VideoItemProps } from "@/utils/types";
import { useVideoPlayer, VideoView } from "expo-video";
import { useIsFocused } from "@react-navigation/native";
import { Image } from "expo-image";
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
    bypassRegistry = false,
    onVideoReady,
  }: {
    uri: string | number;
    videoId: string | number;
    style: any;
    isPlaying: boolean;
    isFocused: boolean;
    bypassRegistry?: boolean;
    onVideoReady?: () => void;
  }) {
    const isPlayerReleased = useRef(false);
    const playerRefs = useVideoPlayerRefsOptional();
    const isRegistered = useRef(false);
    const hasNotifiedReady = useRef(false);
    // Trigger to force effect re-run when re-registration is needed
    const [reRegisterTrigger, setReRegisterTrigger] = useState(0);

    const player = useVideoPlayer(uri, (player) => {
      try {
        player.loop = true;
        player.muted = true;
        // For bypassed videos, start playing immediately
        if (bypassRegistry && isPlaying) {
          player.play();
        } else {
          player.pause();
        }
      } catch (error) {
        console.warn('Player initialization error:', error);
      }
    });

    // Reset refs when videoId changes (FlashList recycles components)
    useEffect(() => {
      hasNotifiedReady.current = false;
      isRegistered.current = false;
      isPlayerReleased.current = false; // Critical: must reset or registerPlayer won't be called
    }, [videoId]);

    // Store current values in refs to avoid stale closures in listener
    const isPlayingRef = useRef(isPlaying);
    const isFocusedRef = useRef(isFocused);
    useEffect(() => {
      isPlayingRef.current = isPlaying;
      isFocusedRef.current = isFocused;
    }, [isPlaying, isFocused]);

    // Track previous videoId to detect changes within the effect
    const prevVideoIdEffectRef = useRef(videoId);

    // Listen for video status changes - OPTIMIZED for performance
    // Remove listener immediately after video becomes ready to avoid FPS drop during playback
    useEffect(() => {
      if (!player) return;

      // Reset hasNotifiedReady when videoId changes (detect recycling within effect)
      if (prevVideoIdEffectRef.current !== videoId) {
        prevVideoIdEffectRef.current = videoId;
        hasNotifiedReady.current = false;
      }

      // If already ready for THIS video, don't add listener
      if (hasNotifiedReady.current) {
        onVideoReady?.();
        return;
      }

      const subscription = player.addListener('statusChange', (status) => {
        // Handle error - video might not be ready on CDN yet, retry
        if (status.status === 'error' && isPlayingRef.current && isFocusedRef.current) {
          hasNotifiedReady.current = false;
          player.replaceAsync(uri);
          return;
        }

        // ONE-TIME CHECK: Video is ready - trigger thumbnail fade-out and REMOVE LISTENER
        if (status.status === 'readyToPlay') {
          hasNotifiedReady.current = true;
          onVideoReady?.();
          subscription.remove(); // Stop listening to save resources
        }
      });

      return () => {
        subscription.remove();
      };
    }, [player, videoId, uri, onVideoReady]);

    // Subscribe to re-registration requests (when player evicted but became current again)
    useEffect(() => {
      if (bypassRegistry || !playerRefs) return;

      return playerRefs.subscribeToReRegister(videoId, () => {
        // Force effect to re-run by updating trigger
        setReRegisterTrigger(prev => prev + 1);
      });
    }, [bypassRegistry, playerRefs, videoId]);

    // Register player with refs - re-register if was evicted
    // Skip registration for bypassed videos (local previews)
    useEffect(() => {
      if (bypassRegistry) {
        // Bypassed videos handle their own playback
        if (isPlaying && isFocused && !isPlayerReleased.current) {
          try { player.play(); } catch (e) { }
        } else {
          try { player.pause(); } catch (e) { }
        }
        return;
      }

      if (!playerRefs || isPlayerReleased.current) return;

      // IMPORTANT: Order matters!
      // 1. First register/re-register player to ensure it's in registry
      // 2. Then call setCurrentPlaying which will find it and play
      playerRefs.registerPlayer(videoId, player);
      isRegistered.current = true;

      // When this video should be playing (visible && active), notify the context
      // This handles: 1) tab navigation (focus change), 2) returning to evicted video
      // Now that player is in registry, setCurrentPlaying will find it and play directly
      if (isPlaying && isFocused) {
        playerRefs.setCurrentPlaying(videoId);
      }
    }, [playerRefs, videoId, player, isFocused, bypassRegistry, isPlaying, reRegisterTrigger]);

    // Cleanup player on unmount
    // Note: expo-video often cleans up the native object before this runs,
    // which is fine - we just catch the error and mark as released
    useEffect(() => {
      return () => {
        if (isPlayerReleased.current) return;
        try {
          player.pause();
          // Use async version to prevent UI freeze on iOS
          player.replaceAsync(null);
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
      prevProps.isFocused === nextProps.isFocused &&
      prevProps.bypassRegistry === nextProps.bypassRegistry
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
  thumbnailUrl,
}: VideoItemProps & { videoId?: string | number }) {
  // Local videos (file://, content://, or expo-cache) bypass registry to avoid MAX_PLAYERS limit
  // These are temporary preview videos in AddContent and Preview pages
  const isLocalVideo = typeof uri === 'string' && !uri.startsWith('http');
  const bypassRegistry = isLocalVideo;
  const isFocused = useIsFocused();
  const [isAppActive, setIsAppActive] = useState(true);

  // Thumbnail fade-out animation for smooth video transition
  const thumbnailOpacity = useSharedValue(1);
  const isVideoReadyRef = useRef(false);

  // Derived values - no state needed
  const isCarouselActive = itemIndex === currentIndex;
  const baseMountCondition = !isStop && isAppActive;
  // Only mount if: 1) Base conditions met, 2) FIRST mount requires isCarouselActive
  const initialMountCondition = baseMountCondition && isCarouselActive;
  const [shouldMount, setShouldMount] = useState(initialMountCondition);
  const wasMountedRef = useRef(initialMountCondition);

  // Compute effective video ID early for recycling detection
  const currentVideoId = videoId ?? `video_${itemIndex}`;
  const prevVideoIdRef = useRef(currentVideoId);

  // Reset mount state and thumbnail when videoId changes (FlashList recycling detection)
  // This ensures each video starts fresh when the component is recycled
  useEffect(() => {
    if (prevVideoIdRef.current !== currentVideoId) {
      prevVideoIdRef.current = currentVideoId;
      isVideoReadyRef.current = false;
      thumbnailOpacity.value = 1; // Reset thumbnail visibility

      const newShouldMount = isCarouselActive && baseMountCondition;
      wasMountedRef.current = newShouldMount; // Keep in sync with shouldMount
      setShouldMount(newShouldMount);
    }
  }, [currentVideoId, isCarouselActive, baseMountCondition, thumbnailOpacity]);

  // AppState listener - optimized with ref to avoid state updates when unchanged
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      const isActive = nextAppState === 'active';
      setIsAppActive(prev => prev !== isActive ? isActive : prev);
    });

    return () => subscription.remove();
  }, []);

  // shouldPlay controls playback, isCarouselActive controls mounting
  const shouldPlay = isFocused && baseMountCondition && isCarouselActive

  // Mount/unmount logic - LAZY MOUNTING
  // Only mount video player when this item becomes active in carousel
  useEffect(() => {
    if (!baseMountCondition) {
      if (shouldMount) setShouldMount(false);
      return;
    }

    // Once mounted, stay mounted (for smooth swipe back)
    if (wasMountedRef.current) {
      if (!shouldMount) setShouldMount(true);
      return;
    }

    // First mount: ONLY when this becomes the active carousel item
    if (isCarouselActive && !shouldMount) {
      setShouldMount(true);
      wasMountedRef.current = true;
    }
  }, [baseMountCondition, shouldMount, isCarouselActive, currentVideoId]);

  // Callback when video is ready - fade out thumbnail smoothly
  const handleVideoReady = useCallback(() => {
    if (isVideoReadyRef.current) return;
    isVideoReadyRef.current = true;
    // Smooth fade-out over 300ms
    thumbnailOpacity.value = withTiming(0, {
      duration: 300,
      easing: Easing.out(Easing.ease),
    });
  }, [thumbnailOpacity]);

  // Memoize expensive computations
  const optimizedVideoUri = useMemo(() => uri, [uri]);
  const thumbnailUri = useMemo(() => thumbnailUrl, [thumbnailUrl]);
  const effectiveVideoId = useMemo(() => videoId ?? `video_${itemIndex}`, [videoId, itemIndex]);

  // Memoize styles - these should be stable
  const styleCondition = useMemo(() => isSmall
    ? smallStyle ? smallStyle : { width: size, borderRadius: 10, height: size }
    : { width, borderRadius: 0, aspectRatio: 4 / 5 },
    [isSmall, smallStyle, size]
  );

  const containerStyle = useMemo(() => isSmall
    ? { width: size, height: size }
    : { width, aspectRatio: 4 / 5 },
    [isSmall, size]
  );

  const videoPlayerStyle = useMemo(
    () => [styles.video, styleCondition, { backgroundColor: 'transparent' }],
    [styleCondition]
  );

  // Animated thumbnail style with fade-out capability
  const animatedThumbnailStyle = useAnimatedStyle(() => ({
    opacity: thumbnailOpacity.value,
    position: 'absolute' as const,
    zIndex: 1, // Keep thumbnail above video during transition
  }));

  const thumbnailStyle = useMemo(
    () => [styles.video, styleCondition] as any,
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
      {/* Video player renders first (behind thumbnail) */}
      {shouldMount && (
        <ActiveVideoPlayer
          uri={optimizedVideoUri}
          videoId={effectiveVideoId}
          style={videoPlayerStyle}
          isPlaying={shouldPlay}
          isFocused={isFocused}
          bypassRegistry={bypassRegistry}
          onVideoReady={handleVideoReady}
        />
      )}
      {/* Thumbnail on top - fades out when video is ready */}
      <Animated.View style={animatedThumbnailStyle}>
        <Image
          source={typeof thumbnailUri === 'string' ? { uri: thumbnailUri } : thumbnailUri}
          style={thumbnailStyle}
          contentFit="cover"
          placeholder={{ blurhash: BLURHASH }}
          transition={200}
          cachePolicy="disk"
        />
      </Animated.View>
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
    prevProps.videoId === nextProps.videoId &&
    prevProps.isSmall === nextProps.isSmall
  );
});
VideoItem.displayName = 'VideoItem';

export default VideoItem;