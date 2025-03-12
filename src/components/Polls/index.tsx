import { FlatList, ViewToken } from "react-native";
import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import ProgressBar from "@/components/ProgressBar";

import { pollData } from "@/utils/mockData";
import { Genders, Poll, PollType } from "@/utils/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useAppContext } from "@/context/AppContext";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { BottomSheetModal } from "@gorhom/bottom-sheet";

import CustomBottomSheet from "@/components/CustomBottomSheet";
import PollItem from "./PollItem";
import { styles } from "./Polls.styles";
import FilterContent from "./FilterContent";
import { genderTypes, pollTypes } from "@/utils/constants/BasicConstants";

export default function PollsComponent({
  isVoteRequired,
  pollType,
  pathname
}: {
  isVoteRequired?: boolean;
  pollType?: PollType;
  pathname: string
}) {
  const backgroundColor = useThemeColor("background");
  const [visibleItemIds, setVisibleItemIds] = useState<number[]>([]);
  const { openFilters, setOpenFilters } = useAppContext();
  const bottomSheetModalRef = useRef<BottomSheetModal>(null);
  const snapPoints = useMemo(() => [520, 520], []);
  const [openStates, setOpenStates] = useState({
    pollType: false,
    resultGender: false,
    pollGender: false,
  });
  const [filters, setFilters] = useState({
    pollTypes: pollType ? [pollType] : pollTypes,
    pollGender: genderTypes,
    resultGender: genderTypes,
  });

  useEffect(() => {
    if (openFilters === pathname) {
      bottomSheetModalRef.current?.present();
    }
  }, [openFilters]);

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

  const toggleState = (key: keyof typeof openStates) => {
    setOpenStates(
      (prev) =>
        Object.fromEntries(
          Object.keys(prev).map((k) => [k, k === key ? !prev[key] : false])
        ) as typeof openStates
    );
  };

  const renderPollItem = useCallback(
    ({ item }: { item: Poll }) => {
      return (
        <PollItem
          visibleItemIds={visibleItemIds}
          item={item}
          isVoteRequired={isVoteRequired}
          pathname={pathname}
        />
      );
    },
    [visibleItemIds]
  );

  const memoizedPollData = useMemo(() => pollData as Poll[], []);

  const toggleSelection = (key: keyof typeof filters, value: PollType & Genders) => {
    setFilters((prev) => ({
      ...prev,
      [key]: prev[key].includes(value)
        ? prev[key].filter((item) => item !== value)
        : [...prev[key], value],
    }));
  };

  const handleDismiss = () => {
    setOpenFilters("");
    setOpenStates({
      pollType: false,
      resultGender: false,
      pollGender: false,
    });
  };

  return (
    <GestureHandlerRootView
      style={[styles.container, { backgroundColor: backgroundColor }]}
    >
      <FlatList
        ListHeaderComponent={isVoteRequired ? <ProgressBar /> : null}
        showsVerticalScrollIndicator={false}
        data={memoizedPollData}
        renderItem={renderPollItem}
        keyExtractor={(item) => item.id.toString()}
        disableScrollViewPanResponder={true}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
      />

      <CustomBottomSheet
        ref={bottomSheetModalRef}
        containerStyle={styles.contentContainer}
        snapPoints={snapPoints}
        onDismiss={handleDismiss}
      >
        <FilterContent
          hasPollTypeFilter={!!pollType ? false : true}
          hasPollbyGenderFilter={!pollType && !isVoteRequired ? false : true}
          filters={filters}
          toggleSelection={toggleSelection}
          openStates={openStates}
          toggleState={toggleState}
        />
      </CustomBottomSheet>
    </GestureHandlerRootView>
  );
}
