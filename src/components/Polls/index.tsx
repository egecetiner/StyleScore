import { Animated, View, ViewToken, Text } from "react-native";
import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import ProgressBar from "@/components/ProgressBar";

import { pollData } from "@/utils/mockData";
import { BottomSheetType, Genders, Poll, PollType } from "@/utils/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { BottomSheetModal } from "@gorhom/bottom-sheet";

import CustomBottomSheet from "@/components/CustomBottomSheet";
import PollItem from "./PollItem";
import { styles } from "./Polls.styles";
import FilterContent from "./FilterContent";
import { genderTypes, pollTypes } from "@/utils/constants/BasicConstants";
import AnimatedHeader from "../Headers/AnimatedHeader";
import SettingsContent from "./SettingsContent";

export default function PollsComponent({
  isVoteRequired,
  pollType,
  pathname,
}: {
  isVoteRequired?: boolean;
  pollType?: PollType;
  pathname: string;
}) {
  const backgroundColor = useThemeColor("background");
  const [visibleItemIds, setVisibleItemIds] = useState<number[]>([]);
  const [bottomSheetType, setBottomSheetType] = useState("");
  const [bottomSheetPollItem, setBottomSheetPollItem] = useState<
    Poll | undefined
  >(undefined);
  const bottomSheetModalRef = useRef<BottomSheetModal>(null);
  const [filters, setFilters] = useState({
    pollTypes: pollType ? [pollType] : pollTypes,
    pollGender: genderTypes,
    resultGender: genderTypes,
  });
  const [openStates, setOpenStates] = useState({
    pollType: false,
    resultGender: false,
    pollGender: false,
  });
  const scrollY = useRef(new Animated.Value(0)).current;
  const translateY = scrollY.interpolate({
    inputRange: [0, 45],
    outputRange: [0, -45],
    extrapolate: "clamp",
  });

  useEffect(() => {
    if (bottomSheetType !== "") {
      bottomSheetModalRef.current?.present();
    }
  }, [bottomSheetType]);

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 50,
  }).current;

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: Array<ViewToken> }) => {
      const currentlyVisibleIds = viewableItems.map((viewableItem) => {
        return viewableItem.item.id;
      });
      setVisibleItemIds(currentlyVisibleIds);
    }
  ).current;

  const renderPollItem = useCallback(
    ({ item }: { item: Poll }) => {
      return (
        <PollItem
          visibleItemIds={visibleItemIds}
          item={item}
          isVoteRequired={isVoteRequired}
          pathname={pathname}
          openBottomSheet={openBottomSheet}
        />
      );
    },
    [visibleItemIds]
  );

  const memoizedPollData = useMemo(() => pollData as Poll[], []);

  const toggleSelection = (
    key: keyof typeof filters,
    value: PollType & Genders
  ) => {
    setFilters((prev) => ({
      ...prev,
      [key]: prev[key].includes(value)
        ? prev[key].filter((item) => item !== value)
        : [...prev[key], value],
    }));
  };

  const toggleState = (key: keyof typeof openStates) => {
    setOpenStates(
      (prev) =>
        Object.fromEntries(
          Object.keys(prev).map((k) => [k, k === key ? !prev[key] : false])
        ) as typeof openStates
    );
  };

  const handleDismiss = () => {
    setBottomSheetType("");
    setBottomSheetPollItem(undefined);
    bottomSheetModalRef.current?.dismiss();
  };

  const onScroll = Animated.event(
    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
    { useNativeDriver: true }
  );

  const BottomSheetContent = () => {
    switch (bottomSheetType) {
      case BottomSheetType.Filter:
        return (
          <FilterContent
            hasPollTypeFilter={!!pollType ? false : true}
            hasPollbyGenderFilter={!pollType && !isVoteRequired ? false : true}
            filters={filters}
            toggleSelection={toggleSelection}
            toggleState={toggleState}
            openStates={openStates}
          />
        );
      case BottomSheetType.PollSettings:
        return <SettingsContent bottomSheetPollItem={bottomSheetPollItem} handleDismiss={handleDismiss} />;
      case BottomSheetType.Message:
        return <SettingsContent />;
      case BottomSheetType.Comment:
        return <SettingsContent />;
      case BottomSheetType.Results:
        return <SettingsContent />;
    }
  };

  const openFilters = () => {
    setBottomSheetType(BottomSheetType.Filter);
  };

  const openBottomSheet = (
    pollItem: Poll,
    bottomSheetType: BottomSheetType
  ) => {
    setBottomSheetType(bottomSheetType);
    setBottomSheetPollItem(pollItem);
  };

  return (
    <GestureHandlerRootView style={[styles.container, { backgroundColor }]}>
      <AnimatedHeader setOpenFilters={openFilters} translateY={translateY} />
      <Animated.FlatList
        onScroll={onScroll}
        scrollEventThrottle={16}
        ListHeaderComponent={isVoteRequired ? <ProgressBar /> : null}
        showsVerticalScrollIndicator={false}
        data={memoizedPollData}
        renderItem={renderPollItem}
        keyExtractor={(item) => item.id.toString()}
        disableScrollViewPanResponder={true}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        style={styles.listStyle}
      />

      <CustomBottomSheet
        ref={bottomSheetModalRef}
        containerStyle={styles.contentContainer}
        onDismiss={handleDismiss}
      >
        <BottomSheetContent />
      </CustomBottomSheet>
    </GestureHandlerRootView>
  );
}
