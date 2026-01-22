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
  StyleSheet as RNStyleSheet,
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
import { useTranslation } from "react-i18next";
import { useDiscoverFeed, useFeedItems } from "@/api/queries/useFeedQueries";

const HEADER_HEIGHT = 45;
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

export default function PollsComponent() {
  const pathname = usePathname();
  const { flatListRef } = useAppContext();
  const backgroundColor = useThemeColor("background");
  const borderColor = useThemeColor("borderColor");
  const text = useThemeColor("text");
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();

  const colors = React.useMemo(() => ({
    borderColor,
    text
  }), [borderColor, text]);

  // TanStack Query for discover feed
  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
    isRefetching,
  } = useDiscoverFeed();

  // Transform data to Poll array (memoized)
  const fetchedPollData = useFeedItems(data);

  const [visibleItemIds, setVisibleItemIds] = useState<number[]>([]);
  // Ref to avoid recreating renderPollItem callback on every visibility change
  const visibleItemIdsRef = useRef<number[]>([]);
  const [bottomSheetType, setBottomSheetType] = useState<BottomSheetType | "">("");
  const [bottomSheetPollItem, setBottomSheetPollItem] = useState<Poll | undefined>(undefined);
  const [bottomSheetPollItemIsVoted, setBottomSheetPollItemIsVoted] = useState(false);

  const bottomSheetModalRef = useRef<BottomSheetModal>(null);
  const isSheetOpenRef = useRef(false);

  const pendingOpenRef = useRef<null | { type: BottomSheetType }>(null);

  const [filters, setFilters] = useState({
    pollTypes: pollTypes,
    pollGender: genderTypes,
    resultGender: genderTypes,
  });
  const scrollY = useRef(new Animated.Value(0)).current;

  // diffClamp for bidirectional header animation
  // This clamps the accumulated scroll delta to [0, HEADER_HEIGHT + SCROLL_UP_THRESHOLD]
  // We add a threshold so when scrolling up, it has to traverse the threshold before
  // the value drops below HEADER_HEIGHT (which is where the header starts showing).
  const SCROLL_UP_THRESHOLD = 300;
  const clampedScrollY = useMemo(
    () => Animated.diffClamp(scrollY, 0, HEADER_HEIGHT + SCROLL_UP_THRESHOLD),
    [scrollY]
  );
  const isAndroid = Platform.OS === "android";
  const isLargeInset = insets.top >= 30;

  // Calculate total header height including safe area
  const totalHeaderHeight = HEADER_HEIGHT + insets.top - 5 + (isAndroid ? (isLargeInset ? 5 : 10) : 0);

  // For header visibility factor (used in AnimatedHeader)
  const scrollBasedFactor = useMemo(() =>
    scrollY.interpolate({
      inputRange: [0, HEADER_HEIGHT],
      outputRange: [0, 1],
      extrapolate: "clamp",
    }),
    [scrollY]
  );

  // Header's translate value (matches AnimatedHeader logic)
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

  // Sticky progress line position: follows header animation
  const stickyProgressLineTranslateY = useMemo(() =>
    headerTranslate,
    [headerTranslate]
  );

  // ProgressBar height + insets.top + margins = when it scrolls out of view
  // Show sticky progress line only after ProgressBar is scrolled out
  const PROGRESS_BAR_SCROLL_THRESHOLD = 100 + insets.top + 10 + 14; // height + insets.top + marginTop + marginBottom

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
      pendingOpenRef.current = { type }; // sadece type beklemede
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
        />
      );
    },
    [openBottomSheet, filters.resultGender, colors]
  );

  // Force re-render of list items when visibility changes
  useEffect(() => {
    // This effect triggers when visibleItemIds changes,
    // but renderPollItem uses the ref so it doesn't recreate on each change
  }, [visibleItemIds]);

  const onScroll = Animated.event(
    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
    { useNativeDriver: true }
  );

  // Stable keyExtractor to prevent re-renders
  const keyExtractor = useCallback((item: Poll) => item.id.toString(), []);

  // Override item layout for better performance
  const overrideItemLayout = useCallback((layout: { span?: number; size?: number }, item: Poll) => {
    layout.size = 450; // Estimated height for each poll item
  }, []);

  // Load more when reaching end of list
  const loadMore = useCallback(() => {
    if (hasNextPage && !isLoading && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [hasNextPage, isLoading, isFetchingNextPage, fetchNextPage]);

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

  // Footer component for loading indicator
  const renderFooter = useCallback(() => {
    if (!isFetchingNextPage) return null;
    return (
      <View style={{ padding: 16, alignItems: 'center' }}>
        <ActivityIndicator size="small" color={text} />
      </View>
    );
  }, [isFetchingNextPage, text]);

  // Empty state component
  const renderEmpty = useCallback(() => {
    if (isLoading) return null;
    return (
      <View style={emptyStyles.emptyContainer}>
        <Text style={[emptyStyles.emptyText, { color: text }]}>
          {t("noPostsYet")}
        </Text>
      </View>
    );
  }, [isLoading, text, t]);

  // Initial loading state
  if (isLoading && fetchedPollData.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={text} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <AnimatedHeader setOpenFilters={openFilters} scrollY={scrollY} clampedScrollY={clampedScrollY} />

      <StickyProgressLine
        top={totalHeaderHeight}
        translateY={stickyProgressLineTranslateY}
        opacity={stickyProgressLineOpacity}
      />

      <AnimatedFlashList
        ref={flatListRef}
        onScroll={onScroll}
        scrollEventThrottle={16}
        ListHeaderComponent={<ProgressBar />}
        ListFooterComponent={renderFooter}
        ListEmptyComponent={renderEmpty}
        showsVerticalScrollIndicator={false}
        data={fetchedPollData}
        renderItem={renderPollItem}
        keyExtractor={keyExtractor}
        disableScrollViewPanResponder={true}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        extraData={visibleItemIds}
        contentContainerStyle={styles.listStyle}
        // @ts-ignore
        estimatedItemSize={450}
        drawDistance={SCREEN_HEIGHT * 2}
        estimatedListSize={{
          height: SCREEN_HEIGHT,
          width: SCREEN_WIDTH
        }}
        onEndReached={loadMore}
        onEndReachedThreshold={0.7}
        // Memory optimizations
        removeClippedSubviews={true}
        overrideItemLayout={overrideItemLayout}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => refetch()}
            progressViewOffset={90}
          />
        }
      />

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
          setFilters={setFilters}
          filters={filters}
        />
      </CustomBottomSheet>
    </View>
  );
}

const emptyStyles = RNStyleSheet.create({
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyText: {
    fontSize: 16,
    fontFamily: "ibmplexsans-regular",
    textAlign: "center",
    opacity: 0.6,
  },
});
