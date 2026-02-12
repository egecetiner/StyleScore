import { View, Text, StyleSheet, Dimensions, ActivityIndicator, NativeSyntheticEvent, NativeScrollEvent, Platform } from "react-native";
import { FlashList } from "@shopify/flash-list";
import { Image } from "expo-image";
import { useThemeColor } from "@/hooks/useThemeColor";
import React, { useState, useCallback, useRef, useMemo, useEffect } from "react";
import { useIsFocused } from "@react-navigation/native";

import { BottomSheetType, Poll, PollType, RateItPoll } from "@/utils/types";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import CustomBottomSheet from "@/components/CustomBottomSheet";
import { usePathname } from "expo-router";
import { genderTypes } from "@/utils/constants/basicConstants";
import PollItem from "@/components/Polls/PollItem";
import { PollsBottomSheetContent } from "@/components/Polls/BottomSheetContents";
import { useTranslation } from "react-i18next";
import { useBestStylesLeaderboard } from "@/api/queries";
import type { LeaderboardPeriod, BestStyleEntry } from "@/api/client";
import { formatTimeRemaining } from "@/utils/formatTimeRemaining";
import { VideoPlayerRefsProvider, useVideoPlayerRefs } from "@/context/VideoVisibilityContext";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");
const ESTIMATED_ITEM_HEIGHT = 600;

const PERIOD_MAP: Record<string, LeaderboardPeriod> = {
  daily: "DAILY",
  weekly: "WEEKLY",
  monthly: "MONTHLY",
};

const transformToPoll = (entry: BestStyleEntry): RateItPoll => {
  const totalVotes = entry.voteCount || 0;
  const totalScore = (entry.ratingAverage || 0) * totalVotes;
  const perGenderVotes = totalVotes / 4;
  const perGenderScore = totalScore / 4;

  return {
    id: entry.id,
    pollType: PollType.RateIt,
    title: entry.title || "",
    commentsAllowed: entry.commentsAllowed ?? true,
    goProfileAllowed: entry.goProfileAllowed ?? true,
    createdAt: new Date().toISOString(),
    comments: [],
    commentCount: entry.commentCount || 0,
    creatorId: entry.creatorId,
    hasVoted: true,
    creator: entry.creator,
    medias: entry.media.map((m, index) => ({
      id: m.id ?? `${entry.id}_media_${index}`, // Add media ID for video tracking
      uri: m.url,
      type: m.type.toLowerCase() as "image" | "video",
      goProfileAllowed: true,
    })),
    votes: {
      all: { totalVotes, totalScore },
      men: { totalVotes: perGenderVotes, totalScore: perGenderScore },
      women: { totalVotes: perGenderVotes, totalScore: perGenderScore },
      nonbinary: { totalVotes: perGenderVotes, totalScore: perGenderScore },
      others: { totalVotes: perGenderVotes, totalScore: perGenderScore },
    },
  };
};

function TabContentInner({ type, isActive }: { type: "daily" | "weekly" | "monthly"; isActive: boolean }) {
  const pathname = usePathname();
  const textColor = useThemeColor("text");
  const backgroundColor = useThemeColor("background");
  const borderColor = useThemeColor("borderColor");
  const { t } = useTranslation();
  const { setCurrentPlaying, pauseAll } = useVideoPlayerRefs();
  const isFocused = useIsFocused();

  // Combined active state: both TabView tab must be active AND screen must be focused
  const isReallyActive = isActive && isFocused;

  const period = PERIOD_MAP[type];
  const { data, isLoading, error } = useBestStylesLeaderboard(period);

  const colors = React.useMemo(() => ({
    borderColor,
    text: textColor
  }), [borderColor, textColor]);

  const currentVisibleIndexRef = useRef<number>(0);
  // Flag to prevent onViewableItemsChanged from overriding initial video
  const hasInitializedRef = useRef<boolean>(false);
  // Ref for periodic memory cleanup
  const lastCleanupIndexRef = useRef<number>(0);
  const MEMORY_CLEANUP_INTERVAL = 10;

  const pollData = useMemo(() => {
    if (!data?.data) return [];
    return data.data.map(transformToPoll);
  }, [data?.data]);

  // Store pollData in ref for callback access without stale closures
  const pollDataRef = useRef<Poll[]>([]);
  pollDataRef.current = pollData;

  const remainingTime = useMemo(() => {
    if (!data?.remainingTime) return { hours: 0, minutes: 0, seconds: 0 };
    return {
      hours: data.remainingTime.hours,
      minutes: data.remainingTime.minutes,
      seconds: data.remainingTime.seconds,
    };
  }, [data?.remainingTime]);

  const [bottomSheetType, setBottomSheetType] = useState<BottomSheetType | "">("");
  const [bottomSheetPollItem, setBottomSheetPollItem] = useState<Poll | undefined>(undefined);
  const [bottomSheetPollItemIsVoted, setBottomSheetPollItemIsVoted] = useState(false);
  const [hasBeenOpened, setHasBeenOpened] = useState(false);

  const bottomSheetModalRef = useRef<BottomSheetModal>(null);
  const isSheetOpenRef = useRef(false);
  const pendingOpenRef = useRef<null | { type: BottomSheetType }>(null);

  // Direct player control for scroll changes (not initial load)
  const handleVideoChange = useCallback((newIndex: number) => {
    if (newIndex === currentVisibleIndexRef.current) return;
    if (newIndex < 0 || newIndex >= pollDataRef.current.length) return;

    currentVisibleIndexRef.current = newIndex;

    // Periodic memory cleanup - clear image cache every N items scrolled
    if (Math.abs(newIndex - lastCleanupIndexRef.current) >= MEMORY_CLEANUP_INTERVAL) {
      Image.clearMemoryCache();
      lastCleanupIndexRef.current = newIndex;
    }

    const poll = pollDataRef.current[newIndex];
    const firstMediaId = poll?.medias?.[0]?.id ?? `${poll?.id}_0`;
    setCurrentPlaying(firstMediaId);
  }, [setCurrentPlaying]);

  // onViewableItemsChanged - SKIP during initial render, only for scroll
  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: any[] }) => {
    // Skip until initial video is set
    if (!hasInitializedRef.current) return;

    if (viewableItems && viewableItems.length > 0) {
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
    minimumViewTime: 0,
  }).current;

  // Initial load - play first video (index 0) immediately when data is available
  useEffect(() => {
    if (pollData.length > 0 && isReallyActive && !hasInitializedRef.current) {
      const firstPoll = pollData[0];
      if (firstPoll) {
        const firstMediaId = firstPoll.medias?.[0]?.id ?? `${firstPoll.id}_0`;
        currentVisibleIndexRef.current = 0;
        setCurrentPlaying(firstMediaId);
        // Enable onViewableItemsChanged after initial video is set
        hasInitializedRef.current = true;
      }
    }
  }, [pollData.length, isReallyActive, setCurrentPlaying]);

  // Handle tab active changes - pause when leaving
  useEffect(() => {
    if (!isReallyActive) {
      // Tab lost focus - pause all videos, reset initialization flag, and clear image cache
      pauseAll();
      hasInitializedRef.current = false;
      Image.clearMemoryCache();
    }
  }, [isReallyActive, pauseAll]);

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
    setBottomSheetPollItem(pollItem);
    setBottomSheetPollItemIsVoted(isVoted);
    setBottomSheetType(type);

    bottomSheetModalRef.current?.present();
  }, []);

  const renderPollItem = useCallback(
    ({ item, index }: { item: Poll, index: number }) => {
      return (
        <PollItem
          item={item as any}
          isVoteRequired={false}
          openBottomSheet={openBottomSheet}
          resultGender={genderTypes}
          rank={index + 1}
          isTabActive={isReallyActive}
          colors={colors}
        />
      );
    },
    [openBottomSheet, isReallyActive, colors]
  );

  const onSheetDismiss = () => {
    if (pendingOpenRef.current) {
      const nextType = pendingOpenRef.current.type;
      pendingOpenRef.current = null;

      setBottomSheetType(nextType);
      bottomSheetModalRef.current?.present();
      return;
    }

    isSheetOpenRef.current = false;
    setBottomSheetType("");
    setBottomSheetPollItem(undefined);
  };

  const handleDismiss = () => {
    bottomSheetModalRef.current?.dismiss();
  };

  if (isLoading) {
    return (
      <View style={[localStyles.container, localStyles.loadingContainer, { backgroundColor }]}>
        <ActivityIndicator size="large" color={textColor} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={[localStyles.container, localStyles.loadingContainer, { backgroundColor }]}>
        <Text style={[localStyles.errorText, { color: textColor }]}>
          {t("common.errorLoading")}
        </Text>
      </View>
    );
  }

  return (
    <View style={[localStyles.container, { backgroundColor }]}>

      <FlashList
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        data={pollData}
        ListHeaderComponent={<View style={localStyles.timer}>
          <Text style={[localStyles.timerText, { color: textColor }]}>
            {t("leaderboard.remainingTime")}: {formatTimeRemaining(remainingTime, t)}
          </Text>
        </View>}
        ListEmptyComponent={
          <View style={localStyles.emptyContainer}>
            <Text style={[localStyles.emptyText, { color: textColor, textAlign: 'center' }]}>
              {t("leaderboard.minimumVotesNotReached")}
            </Text>
          </View>
        }
        renderItem={renderPollItem}
        keyExtractor={(item) => item.medias?.[0]?.id ?? item.id.toString()}
        disableScrollViewPanResponder={true}
        // @ts-ignore - FlashList specific prop
        estimatedItemSize={ESTIMATED_ITEM_HEIGHT}
        removeClippedSubviews={Platform.OS === 'ios'}
        maxToRenderPerBatch={1}
        windowSize={2}
        initialNumToRender={1}
        estimatedListSize={{
          height: SCREEN_HEIGHT,
          width: SCREEN_WIDTH
        }}
      />

      <CustomBottomSheet
        ref={bottomSheetModalRef}
        containerStyle={localStyles.contentContainer}
        onDismiss={onSheetDismiss}
      >
        {hasBeenOpened && (
          <PollsBottomSheetContent
            bottomSheetType={bottomSheetType}
            bottomSheetPollItem={bottomSheetPollItem}
            bottomSheetPollItemIsVoted={bottomSheetPollItemIsVoted}
            handleDismiss={handleDismiss}
            pathname={pathname}
          />
        )}
      </CustomBottomSheet>
    </View>
  );
}

// Wrap with VideoPlayerRegistryProvider
const TabContent = ({ type, isActive }: { type: "daily" | "weekly" | "monthly"; isActive: boolean }) => {
  return (
    <VideoPlayerRefsProvider>
      <TabContentInner type={type} isActive={isActive} />
    </VideoPlayerRefsProvider>
  );
};

export default TabContent;

const localStyles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: 30,
    flexGrow: 1,
  },
  timer: {
    justifyContent: "center",
    alignItems: "center",
    marginTop: 16,
    marginBottom: 8,
  },
  timerText: {
    opacity: 0.3,
    fontSize: 10,
    fontFamily: "sen-regular",
  },
  loadingContainer: {
    justifyContent: "center",
    alignItems: "center",
  },
  errorText: {
    fontSize: 14,
    fontFamily: "sen-regular",
    opacity: 0.5,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    height: SCREEN_HEIGHT * 0.6,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "sen-regular",
    opacity: 0.5,
    paddingHorizontal: 40,
  },
});

// Re-export styles for backward compatibility
export const styles = localStyles;
