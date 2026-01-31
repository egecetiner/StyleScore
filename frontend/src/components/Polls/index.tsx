import React, { useState, useCallback, useRef, useMemo, useEffect } from "react";
import {
  Animated,
  RefreshControl,
  View,
  ViewToken,
  Platform,
  Dimensions,
  ActivityIndicator,
  Text,
} from "react-native";
import { AnimatedFlashList } from "@shopify/flash-list";
import ProgressBar from "@/components/ProgressBar";

import { BottomSheetType, Poll } from "@/utils/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import CustomBottomSheet from "@/components/CustomBottomSheet";
import PollItem from "./PollItem";
import { styles } from "./Polls.styles";
import { genderTypes, pollTypes } from "@/utils/constants/basicConstants";
import AnimatedHeader from "../Headers/AnimatedHeader";
import { useAppContext } from "@/context/AppContext";
import { usePathname } from "expo-router";
import { PollsBottomSheetContent } from "./BottomSheetContents";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import StickyProgressLine from "@/components/ProgressBar/StickyProgressLine";
import { useDiscoverFeed, getAllFeedItemsFromInfiniteData, useRefreshFeed } from "@/api/queries/useFeedQueries";
import { useTranslation } from "react-i18next";

const HEADER_HEIGHT = 45;
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

export default function PollsComponent() {
  const { t } = useTranslation();
  const pathname = usePathname();
  const { flatListRef } = useAppContext();
  const backgroundColor = useThemeColor("background");
  const borderColor = useThemeColor("borderColor");
  const text = useThemeColor("text");
  const insets = useSafeAreaInsets();

  const colors = useMemo(() => ({
    borderColor,
    text
  }), [borderColor, text]);

  // Filters state - must be declared before useDiscoverFeed
  const [filters, setFilters] = useState({
    pollTypes: pollTypes,
    pollGender: genderTypes,
    resultGender: genderTypes,
  });

  // Backend data fetching with infinite scroll
  // pollTypes and pollGender filters trigger new API requests
  // resultGender is used locally for vote display (no API request)
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    refetch,
    isRefetching,
  } = useDiscoverFeed(filters.pollTypes, filters.pollGender);

  // Transform backend data to Poll[] format
  const feedData = useMemo(() => getAllFeedItemsFromInfiniteData(data), [data]);

  // Proper refresh hook that resets to first page
  const resetFeed = useRefreshFeed();
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    setIsManualRefreshing(true);
    await resetFeed();
    setIsManualRefreshing(false);
  }, [resetFeed]);

  // Track filter loading state to show loading indicator during filter fetch
  const [isFilterLoading, setIsFilterLoading] = useState(false);
  const filterLoadingStartTimeRef = useRef<number>(0);
  const MIN_LOADING_DURATION = 250; // Minimum loading display time in ms

  // When filter loading ends (new data arrives), reset scroll position
  useEffect(() => {
    if (isFilterLoading && !isLoading) {
      // Calculate remaining time to meet minimum loading duration
      const elapsedTime = Date.now() - filterLoadingStartTimeRef.current;
      const remainingTime = Math.max(0, MIN_LOADING_DURATION - elapsedTime);

      setTimeout(() => {
        // Data has loaded, reset scroll position
        flatListRef.current?.scrollToOffset({
          offset: 0,
          animated: false,
        });
        setIsFilterLoading(false);
      }, remainingTime);
    }
  }, [isLoading, isFilterLoading, flatListRef]);

  const [visibleItemIds, setVisibleItemIds] = useState<(string | number)[]>([]);
  const visibleItemIdsRef = useRef<(string | number)[]>([]);
  const [bottomSheetType, setBottomSheetType] = useState<BottomSheetType | "">("");
  const [bottomSheetPollItem, setBottomSheetPollItem] = useState<Poll | undefined>(undefined);
  const [bottomSheetPollItemIsVoted, setBottomSheetPollItemIsVoted] = useState(false);

  const bottomSheetModalRef = useRef<BottomSheetModal>(null);
  const isSheetOpenRef = useRef(false);
  const pendingOpenRef = useRef<null | { type: BottomSheetType }>(null);

  const scrollY = useRef(new Animated.Value(0)).current;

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

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 50,
    minimumViewTime: 100,
  }).current;

  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      const newVisibleIds = viewableItems.map((item) => item.item.id);
      visibleItemIdsRef.current = newVisibleIds;
      setVisibleItemIds(newVisibleIds);
    },
    []
  );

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
    setBottomSheetPollItem(pollItem);
    setBottomSheetPollItemIsVoted(isVoted);
    setBottomSheetType(type);
    bottomSheetModalRef.current?.present();
  }, []);

  const renderPollItem = useCallback(
    ({ item }: { item: Poll }) => {
      return (
        <PollItem
          visibleItemIds={visibleItemIdsRef.current}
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

  const onScroll = Animated.event(
    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
    { useNativeDriver: true }
  );

  // Load more when reaching end
  const onEndReached = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const openFilters = useCallback(() => {
    if (isSheetOpenRef.current) {
      pendingOpenRef.current = { type: BottomSheetType.Filter };
      bottomSheetModalRef.current?.dismiss();
      return;
    }

    isSheetOpenRef.current = true;
    setBottomSheetType(BottomSheetType.Filter);
    bottomSheetModalRef.current?.present();
  }, []);

  const onSheetDismiss = useCallback(() => {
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
  }, []);

  const handleDismiss = useCallback(() => {
    bottomSheetModalRef.current?.dismiss();
  }, []);

  // Handle poll update from settings (e.g., goProfileAllowed toggle)
  const handlePollUpdate = useCallback((updatedPoll: Poll) => {
    setBottomSheetPollItem(updatedPoll);
  }, []);

  // Handle filter change: normalize empty arrays to full arrays and scroll to top
  const handleFilterChange = useCallback((newFilters: typeof filters) => {
    // Normalize empty arrays to "all" (empty means all selected in backend, so UI should match)
    const normalizedFilters = {
      pollTypes: newFilters.pollTypes.length === 0 ? pollTypes : newFilters.pollTypes,
      pollGender: newFilters.pollGender.length === 0 ? genderTypes : newFilters.pollGender,
      resultGender: newFilters.resultGender.length === 0 ? genderTypes : newFilters.resultGender,
    };

    // Check if pollTypes or pollGender changed (triggers new API request)
    const pollTypesChanged = JSON.stringify(normalizedFilters.pollTypes) !== JSON.stringify(filters.pollTypes);
    const pollGenderChanged = JSON.stringify(normalizedFilters.pollGender) !== JSON.stringify(filters.pollGender);

    if (pollTypesChanged || pollGenderChanged) {
      // Set filter loading state to show loading indicator
      filterLoadingStartTimeRef.current = Date.now();
      setIsFilterLoading(true);
    }

    setFilters(normalizedFilters);
  }, [filters.pollTypes, filters.pollGender]);

  // Footer component for loading indicator
  const ListFooterComponent = useCallback(() => {
    if (!isFetchingNextPage) return null;
    return (
      <View style={{ padding: 20, alignItems: 'center' }}>
        <ActivityIndicator size="small" color={text} />
      </View>
    );
  }, [isFetchingNextPage, text]);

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
      {/* Show loading indicator during filter fetch */}
      {isFilterLoading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={text} />
        </View>
      ) : (
        <AnimatedFlashList
          ref={flatListRef}
          onScroll={onScroll}
          scrollEventThrottle={16}
          ListHeaderComponent={<ProgressBar />}
          ListFooterComponent={ListFooterComponent}
          showsVerticalScrollIndicator={false}
          data={feedData}
          renderItem={renderPollItem}
          keyExtractor={(item) => item.id.toString()}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          extraData={visibleItemIds}
          contentContainerStyle={styles.listStyle}
          // @ts-ignore - FlashList specific prop
          estimatedItemSize={400}
          drawDistance={2500} // Memory optimization: Keep more items rendered
          estimatedListSize={{
            height: SCREEN_HEIGHT,
            width: SCREEN_WIDTH
          }}
          onEndReached={onEndReached}
          onEndReachedThreshold={0.5}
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
        <PollsBottomSheetContent
          bottomSheetType={bottomSheetType}
          bottomSheetPollItem={bottomSheetPollItem}
          bottomSheetPollItemIsVoted={bottomSheetPollItemIsVoted}
          handleDismiss={handleDismiss}
          pathname={pathname}
          setFilters={handleFilterChange}
          filters={filters}
          onPollUpdate={handlePollUpdate}
        />
      </CustomBottomSheet>
    </View>
  );
}
