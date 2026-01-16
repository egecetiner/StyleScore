import React, { useState, useCallback, useRef, useMemo } from "react";
import {
  Animated,
  FlatList,
  RefreshControl,
  View,
  ViewToken,
} from "react-native";
import ProgressBar from "@/components/ProgressBar";

import { pollData } from "@/utils/mockData";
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

const HEADER_HEIGHT = 45;

export default function PollsComponent() {
  const pathname = usePathname();
  const { flatListRef } = useAppContext();
  const backgroundColor = useThemeColor("background");
  const borderColor = useThemeColor("borderColor");
  const text = useThemeColor("text");

  const colors = React.useMemo(() => ({
    borderColor,
    text
  }), [borderColor, text]);

  const [refreshing, setRefreshing] = useState(false);
  const [fetchedPollData, setFetchedPollData] = useState<Poll[]>(pollData as any);
  const [visibleItemIds, setVisibleItemIds] = useState<number[]>([]);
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
  // This clamps the accumulated scroll delta to [0, HEADER_HEIGHT]
  // When scrolling down: value increases towards HEADER_HEIGHT (header hides)
  // When scrolling up: value decreases towards 0 (header shows)
  // At the top of the list (scrollY <= 0), the header always stays visible
  const clampedScrollY = useMemo(
    () => Animated.diffClamp(scrollY, 0, HEADER_HEIGHT),
    [scrollY]
  );

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 50,
  }).current;

  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      setVisibleItemIds(viewableItems.map((item) => item.item.id));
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
          visibleItemIds={visibleItemIds}
          item={item}
          isVoteRequired={true}
          openBottomSheet={openBottomSheet}
          resultGender={filters.resultGender}
          colors={colors}
        />
      );
    },
    [visibleItemIds, openBottomSheet, filters.resultGender, colors]
  );

  const onScroll = Animated.event(
    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
    { useNativeDriver: true }
  );

  const refetch = useCallback(async () => {
    setRefreshing(true);
    try {
      const newData = [...fetchedPollData];
      setFetchedPollData(newData);
    } catch (error) {
      console.error("Veri çekme hatası:", error);
    } finally {
      setRefreshing(false);
    }
  }, [fetchedPollData]);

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

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <AnimatedHeader setOpenFilters={openFilters} scrollY={scrollY} clampedScrollY={clampedScrollY} />
      <Animated.FlatList
        ref={flatListRef as React.RefObject<FlatList<Poll>>}
        initialNumToRender={1}
        maxToRenderPerBatch={5}
        windowSize={5}
        removeClippedSubviews={true}
        onScroll={onScroll}
        scrollEventThrottle={16}
        ListHeaderComponent={<ProgressBar />}
        showsVerticalScrollIndicator={false}
        data={fetchedPollData}
        renderItem={renderPollItem}
        keyExtractor={(item) => item.id.toString()}
        disableScrollViewPanResponder={true}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        style={styles.listStyle}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await refetch();
              setRefreshing(false);
            }}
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
