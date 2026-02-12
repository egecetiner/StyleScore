import React, { useState, useCallback, useRef, useMemo, useEffect } from "react";
import {
  Animated,
  RefreshControl,
  View,
  Platform,
  Dimensions,
  ActivityIndicator,
  Text,
} from "react-native";
import { FlashList } from "@shopify/flash-list";
import { Image } from "expo-image";
import ProgressBar from "@/components/ProgressBar";

import { BottomSheetType, Poll } from "@/utils/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import CustomBottomSheet from "@/components/CustomBottomSheet";
import PollItem from "./PollItem";
import { styles } from "./Polls.styles";
import { genderTypes, pollTypes } from "@/utils/constants/basicConstants";
import AnimatedHeader from "../Headers/AnimatedHeader";
import { useFlatListRef } from "@/context/AppContext";
import { useFeedFilters } from "@/context/FeedFilterContext";
import { usePathname } from "expo-router";
import { PollsBottomSheetContent } from "./BottomSheetContents";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import StickyProgressLine from "@/components/ProgressBar/StickyProgressLine";
import { useDiscoverFeed, getAllFeedItemsFromInfiniteData, useRefreshFeed } from "@/api/queries/useFeedQueries";
import { useTranslation } from "react-i18next";
import { VideoPlayerRefsProvider, useVideoPlayerRefs } from "@/context/VideoVisibilityContext";
import { useIsFocused } from "@react-navigation/native";
import { SkeletonItem } from "./PollsSkeleton";

const HEADER_HEIGHT = 45;
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");
const ESTIMATED_ITEM_HEIGHT = 600;

function PollsComponentInner() {
  const { t } = useTranslation();
  const pathname = usePathname();
  const flatListRef = useFlatListRef();
  const backgroundColor = useThemeColor("background");
  const borderColor = useThemeColor("borderColor");
  const text = useThemeColor("text");
  const insets = useSafeAreaInsets();
  const { setCurrentPlaying, getActiveMediaForPoll, getCurrentPlayingId, playVideo, pauseAll } = useVideoPlayerRefs();
  const isFocused = useIsFocused();

  const colors = useMemo(() => ({
    borderColor,
    text
  }), [borderColor, text]);

  const { filters, setFilters } = useFeedFilters();

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
  } = useDiscoverFeed(filters.pollTypes, filters.pollGender);

  // Use real API data
  const feedData = useMemo(() => getAllFeedItemsFromInfiniteData(data), [data]);

  // Store feedData in ref for worklet access
  const feedDataRef = useRef<Poll[]>([]);
  feedDataRef.current = feedData;

  const resetFeed = useRefreshFeed();
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    setIsManualRefreshing(true);
    await resetFeed();
    setIsManualRefreshing(false);
  }, [resetFeed]);

  const [isFilterLoading, setIsFilterLoading] = useState(false);
  const filterLoadingStartTimeRef = useRef<number>(0);
  const MIN_LOADING_DURATION = 200;

  useEffect(() => {
    if (isFilterLoading && !isLoading) {
      const elapsedTime = Date.now() - filterLoadingStartTimeRef.current;
      const remainingTime = Math.max(0, MIN_LOADING_DURATION - elapsedTime);

      setTimeout(() => {
        flatListRef.current?.scrollToOffset({
          offset: 0,
          animated: false,
        });
        setIsFilterLoading(false);
      }, remainingTime);
    }
  }, [isLoading, isFilterLoading, flatListRef]);

  const [bottomSheetState, setBottomSheetState] = useState<{
    type: BottomSheetType | "";
    pollItem: Poll | undefined;
    isVoted: boolean;
  }>({
    type: "",
    pollItem: undefined,
    isVoted: false,
  });
  const [hasBeenOpened, setHasBeenOpened] = useState(false);

  const bottomSheetModalRef = useRef<BottomSheetModal>(null);
  const isSheetOpenRef = useRef(false);
  const pendingOpenRef = useRef<null | { type: BottomSheetType }>(null);

  // Animated scroll value for header animations (RN Animated)
  const scrollY = useRef(new Animated.Value(0)).current;

  // Ref to track current visible video index (no state = no re-render)
  const currentVisibleIndexRef = useRef<number>(0);
  // Ref to track last cleanup index for periodic memory cleanup
  const lastCleanupIndexRef = useRef<number>(0);
  const MEMORY_CLEANUP_INTERVAL = 10; // Clear memory cache every 10 polls scrolled

  // NOTE: unmountOnBlur: true in tab layout handles component lifecycle
  // When tab changes, component unmounts (videos stop), when coming back it remounts
  // Initial video is started by the "Set first video as active on initial load" effect below

  const SCROLL_UP_THRESHOLD = 300;
  const clampedScrollY = useMemo(
    () => Animated.diffClamp(scrollY, 0, HEADER_HEIGHT + SCROLL_UP_THRESHOLD),
    [scrollY]
  );
  const isAndroid = Platform.OS === "android";
  const isLargeInset = insets.top >= 30;

  const totalHeaderHeight = HEADER_HEIGHT + insets.top - 5 + (isAndroid ? (isLargeInset ? 5 : 10) : 0);

  const scrollBasedFactor = useMemo(() =>
    scrollY.interpolate({
      inputRange: [0, HEADER_HEIGHT],
      outputRange: [0, 1],
      extrapolate: "clamp",
    }),
    [scrollY]
  );

  const headerTranslate = useMemo(() =>
    Animated.multiply(
      clampedScrollY.interpolate({
        inputRange: [0, HEADER_HEIGHT],
        outputRange: [0, -HEADER_HEIGHT],
        extrapolate: "clamp",
      }),
      scrollBasedFactor
    ),
    [clampedScrollY, scrollBasedFactor]
  );

  const stickyProgressLineTranslateY = useMemo(() =>
    headerTranslate,
    [headerTranslate]
  );

  const PROGRESS_BAR_SCROLL_THRESHOLD = 100 + insets.top + 10 + 14;

  const stickyProgressLineOpacity = useMemo(() =>
    scrollY.interpolate({
      inputRange: [0, PROGRESS_BAR_SCROLL_THRESHOLD - 20, PROGRESS_BAR_SCROLL_THRESHOLD],
      outputRange: [0, 0, 1],
      extrapolate: "clamp",
    }),
    [scrollY, PROGRESS_BAR_SCROLL_THRESHOLD]
  );

  // TIKTOK-LEVEL: Direct player control, called from UI thread via runOnJS
  // Uses getActiveMediaForPoll to get the correct carousel media (not always first)
  const handleVideoChange = useCallback((newIndex: number) => {
    if (newIndex === currentVisibleIndexRef.current) return;
    if (newIndex < 0 || newIndex >= feedDataRef.current.length) return;

    currentVisibleIndexRef.current = newIndex;

    // Periodic memory cleanup - clear image cache every N polls scrolled
    if (Math.abs(newIndex - lastCleanupIndexRef.current) >= MEMORY_CLEANUP_INTERVAL) {
      Image.clearMemoryCache();
      lastCleanupIndexRef.current = newIndex;
    }

    const poll = feedDataRef.current[newIndex];
    const firstMedia = poll?.medias?.[0];
    const firstMediaId = firstMedia?.id ?? poll?.id ?? null;

    // Get the active media for this poll (respects carousel index)
    const activeMediaId = firstMediaId ? getActiveMediaForPoll(firstMediaId) : firstMediaId;
    setCurrentPlaying(activeMediaId);
  }, [setCurrentPlaying, getActiveMediaForPoll]);

  // TIKTOK-LEVEL: Direct player control via ViewableItemsChanged
  // Using native viewability guarantees accurate index tracking regardless of item height or offset
  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: any[] }) => {
    if (viewableItems && viewableItems.length > 0) {
      // Find the item closest to being fully visible (or just take the first viewable one if paging)
      // Since we want strict focus, taking the first viewable item with >50% visibility is safest.
      const visibleItem = viewableItems[0];
      if (visibleItem && typeof visibleItem.index === 'number') {
        handleVideoChange(visibleItem.index);
      }
    }
  }).current;

  // Viewability config: Trigger when item is 60% visible
  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 60,
    waitForInteraction: false,
    minimumViewTime: 100,
  }).current;

  // Animation handler only - Video control moved to onViewableItemsChanged
  const handleScroll = useCallback((event: any) => {
    const offsetY = event.nativeEvent.contentOffset.y;
    // Update RN Animated value for header animations
    scrollY.setValue(offsetY);
  }, [scrollY]);

  const openBottomSheet = useCallback((
    pollItem: Poll,
    type: BottomSheetType,
    isVoted: boolean
  ) => {
    if (isSheetOpenRef.current) {
      pendingOpenRef.current = { type };
      bottomSheetModalRef.current?.dismiss();
      return;
    }

    isSheetOpenRef.current = true;
    setHasBeenOpened(true);
    setBottomSheetState({ type, pollItem, isVoted });
    bottomSheetModalRef.current?.present();
  }, []);

  const renderPollItem = useCallback(
    ({ item }: { item: Poll }) => {
      return (
        <PollItem
          item={item}
          isVoteRequired={true}
          openBottomSheet={openBottomSheet}
          resultGender={filters.resultGender}
          colors={colors}
          isHomeFeed={true}
        />
      );
    },
    [openBottomSheet, filters.resultGender, colors]
  );

  const onEndReached = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
      // Clear old images from memory when loading new pages
      Image.clearMemoryCache();
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const openFilters = useCallback(() => {
    if (isSheetOpenRef.current) {
      pendingOpenRef.current = { type: BottomSheetType.Filter };
      bottomSheetModalRef.current?.dismiss();
      return;
    }

    isSheetOpenRef.current = true;
    setHasBeenOpened(true);
    setBottomSheetState(prev => ({ ...prev, type: BottomSheetType.Filter }));
    bottomSheetModalRef.current?.present();
  }, []);

  const onSheetDismiss = useCallback(() => {
    if (pendingOpenRef.current) {
      const nextType = pendingOpenRef.current.type;
      pendingOpenRef.current = null;

      setBottomSheetState(prev => ({ ...prev, type: nextType }));
      bottomSheetModalRef.current?.present();
      return;
    }

    isSheetOpenRef.current = false;
    setBottomSheetState({ type: "", pollItem: undefined, isVoted: false });
  }, []);

  const handleDismiss = useCallback(() => {
    bottomSheetModalRef.current?.dismiss();
  }, []);

  const handlePollUpdate = useCallback((updatedPoll: Poll) => {
    setBottomSheetState(prev => ({ ...prev, pollItem: updatedPoll }));
  }, []);

  const handleFilterChange = useCallback((newFilters: typeof filters) => {
    const normalizedFilters = {
      pollTypes: newFilters.pollTypes.length === 0 ? pollTypes : newFilters.pollTypes,
      pollGender: newFilters.pollGender.length === 0 ? genderTypes : newFilters.pollGender,
      resultGender: newFilters.resultGender.length === 0 ? genderTypes : newFilters.resultGender,
    };

    const pollTypesChanged = JSON.stringify(normalizedFilters.pollTypes) !== JSON.stringify(filters.pollTypes);
    const pollGenderChanged = JSON.stringify(normalizedFilters.pollGender) !== JSON.stringify(filters.pollGender);

    if (pollTypesChanged || pollGenderChanged) {
      filterLoadingStartTimeRef.current = Date.now();
      setIsFilterLoading(true);
    }

    setFilters(normalizedFilters);
  }, [filters.pollTypes, filters.pollGender]);

  const ListFooterComponent = useCallback(() => {
    if (!isFetchingNextPage) return null;
    return (
      <View style={{ padding: 20, alignItems: 'center' }}>
        <ActivityIndicator size="small" color={text} />
      </View>
    );
  }, [isFetchingNextPage, text]);

  // Combined: Handle tab focus changes and initial video load
  // Single effect instead of two - reduces re-render triggers
  useEffect(() => {
    if (!isFocused) {
      pauseAll();
      return;
    }

    // Tab is focused - check if we need to start/resume a video
    const currentId = getCurrentPlayingId();
    const dataLength = feedDataRef.current.length;

    // If no data yet or already playing, skip
    if (dataLength === 0) return;

    // Determine which video should be playing
    const visibleIndex = currentVisibleIndexRef.current;
    const poll = feedDataRef.current[visibleIndex] || feedDataRef.current[0];
    if (!poll) return;

    const firstMediaId = poll.medias?.[0]?.id ?? poll.id;
    const activeMediaId = getActiveMediaForPoll(firstMediaId);

    // Only set if different from current (avoids unnecessary updates)
    if (currentId !== activeMediaId) {
      // Single timer for video setup - reduced from 150-200ms to 100ms
      const timer = setTimeout(() => {
        setCurrentPlaying(activeMediaId);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isFocused, feedData.length, pauseAll, getCurrentPlayingId, setCurrentPlaying, getActiveMediaForPoll]);

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <AnimatedHeader setOpenFilters={openFilters} scrollY={scrollY} clampedScrollY={clampedScrollY} />

      <StickyProgressLine
        top={totalHeaderHeight}
        translateY={stickyProgressLineTranslateY}
        opacity={stickyProgressLineOpacity}
      />
      {(isManualRefreshing) && (
        <View
          style={{
            position: 'absolute',
            top: totalHeaderHeight + 20,
            left: 0,
            right: 0,
            alignItems: 'center',
            zIndex: 9999
          }}
        >
          <ActivityIndicator style={{ transform: [{ scale: 1.5 }] }} size="small" color={text} />
        </View>
      )}
      {isFilterLoading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={text} />
        </View>
      ) : (
        <FlashList
          ref={flatListRef}
          onScroll={handleScroll}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          scrollEventThrottle={16}
          ListHeaderComponent={<ProgressBar />}
          ListFooterComponent={ListFooterComponent}
          showsVerticalScrollIndicator={false}
          data={feedData}
          renderItem={renderPollItem}
          keyExtractor={(item) => item.medias?.[0]?.id ?? item.id.toString()}
          contentContainerStyle={styles.listStyle}
          // @ts-ignore - FlashList specific prop
          estimatedItemSize={ESTIMATED_ITEM_HEIGHT}
          estimatedListSize={{
            height: SCREEN_HEIGHT,
            width: SCREEN_WIDTH
          }}
          removeClippedSubviews={Platform.OS === 'ios'}
          maxToRenderPerBatch={1}
          windowSize={2}
          initialNumToRender={1}
          onEndReached={onEndReached}
          onEndReachedThreshold={0.3}
          ListEmptyComponent={
            !isLoading ? (
              <View style={styles.emptyContainer}>
                <Text style={[styles.emptyText, { color: text }]}>{t("noPollsFound")}</Text>
              </View>
            ) : null
          }
          refreshControl={
            <RefreshControl
              refreshing={isManualRefreshing}
              onRefresh={handleRefresh}
            />
          }
        />
      )}

      <CustomBottomSheet
        ref={bottomSheetModalRef}
        containerStyle={styles.contentContainer}
        onDismiss={onSheetDismiss}
      >
        {hasBeenOpened && (
          <PollsBottomSheetContent
            bottomSheetType={bottomSheetState.type}
            bottomSheetPollItem={bottomSheetState.pollItem}
            bottomSheetPollItemIsVoted={bottomSheetState.isVoted}
            handleDismiss={handleDismiss}
            pathname={pathname}
            setFilters={handleFilterChange}
            filters={filters}
            onPollUpdate={handlePollUpdate}
          />
        )}
      </CustomBottomSheet>
    </View>
  );
}

// Wrap with VideoPlayerRefsProvider and lazy loading
const LazyPollsComponentInner = React.lazy(() =>
  Promise.resolve({ default: PollsComponentInner })
);

export default function PollsComponent() {
  const borderColor = useThemeColor("borderColor");

  const fallback = useMemo(() => (
    <SkeletonItem bgColor={borderColor || '#E5E5E5'} />
  ), [borderColor]);

  return (
    <VideoPlayerRefsProvider>
      <React.Suspense fallback={fallback}>
        <LazyPollsComponentInner />
      </React.Suspense>
    </VideoPlayerRefsProvider>
  );
}

PollsComponentInner.displayName = "PollsComponentInner";
PollsComponent.displayName = "PollsComponent";
