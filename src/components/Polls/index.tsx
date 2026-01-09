import {
  Animated,
  FlatList,
  ViewToken,
} from "react-native";
import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import ProgressBar from "@/components/ProgressBar";

import { pollData } from "@/utils/mockData";
import { BottomSheetType, Genders, Poll, PollType } from "@/utils/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import CustomBottomSheet from "@/components/CustomBottomSheet";
import PollItem from "./PollItem";
import { styles } from "./Polls.styles";
import FilterContent from "./BottomSheetContents/FilterContent";
import { genderTypes, pollTypes } from "@/utils/constants/basicConstants";
import AnimatedHeader from "../Headers/AnimatedHeader";
import SettingsContent from "./BottomSheetContents/SettingsContent";
import ResultHotOrNot from "./BottomSheetContents/ResultContents/ResultHotOrNot";
import ResultBestPiece from "./BottomSheetContents/ResultContents/ResultBestPiece";
import { useAppContext } from "@/context/AppContext";
import CommentContent from "./BottomSheetContents/CommentContent";
import MessageContent from "./BottomSheetContents/MessageContent";
import ResultRateIt from "./BottomSheetContents/ResultContents/ResultRateIt";
import ResultCompetition from "./BottomSheetContents/ResultContents/ResultCompetition";
import Header from "../Headers/BasicHeader";
import Filter from "@/assets/icons/filter.svg";
import {  usePathname } from "expo-router";
import { hookPathnames } from "@/utils/constants/routes";

export default function PollsComponent({
  isVoteRequired,
}: {
  isVoteRequired?: boolean;
}) {
  const pathname = usePathname();
  // Get flatListRef from context for FlatList ref usage
  const { flatListRef } = useAppContext();
  const backgroundColor = useThemeColor("background");
  const textColor = useThemeColor("text");
  const [refreshing, setRefreshing] = useState(false);
  const [fetchedPollData, setFetchedPollData] = useState<Poll[]>(
    pollData
  );
  const [prevPollData, setPrevPollData] = useState<Poll[] | null>(null);
  const [visibleItemIds, setVisibleItemIds] = useState<number[]>([]);
  const [bottomSheetType, setBottomSheetType] = useState("");
  const [bottomSheetPollItem, setBottomSheetPollItem] = useState<
    Poll | undefined
  >(undefined);
  const [bottomSheetPollItemIsVoted, setBottomSheetPollItemIsVoted] =
    useState<boolean>(false);
  const bottomSheetModalRef = useRef<BottomSheetModal>(null);
  const [filters, setFilters] = useState({
    pollTypes: pollTypes,
    pollGender: genderTypes,
    resultGender: genderTypes,
  });
  const [tempFilters, setTempFilters] = useState(filters);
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
  const contentOpacity = scrollY.interpolate({
    inputRange: [0, 45],
    outputRange: [1, 0],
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

  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: Array<ViewToken> }) => {
      setVisibleItemIds(viewableItems.map((item) => item.item.id));
    },
    []
  );
 const openBottomSheet = useCallback(
  (pollItem: Poll, bottomSheetType: BottomSheetType, isVoted: boolean) => {
    setBottomSheetType(bottomSheetType);
    setBottomSheetPollItem(pollItem);
    setBottomSheetPollItemIsVoted(isVoted);
  },
  []
);
  // Memoized render function for PollItem to avoid unnecessary re-renders
  const renderPollItem = useCallback(
    ({ item }: { item: Poll }) => {
      return (
        <PollItem
          visibleItemIds={visibleItemIds}
          item={item}
          isVoteRequired={isVoteRequired}
          openBottomSheet={openBottomSheet}
          resultGender={filters.resultGender}
        />
      );
    },
    [visibleItemIds, isVoteRequired, openBottomSheet, filters.resultGender]
  );

  const toggleSelection = (
    key: keyof typeof filters,
    value: PollType & Genders
  ) => {
    setTempFilters((prev) => ({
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
    setTempFilters(filters);
    setBottomSheetType("");
    setBottomSheetPollItem(undefined);
    bottomSheetModalRef.current?.dismiss();
  };
  const onScroll = Animated.event(
    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
    { useNativeDriver: true }
  );

  const BottomSheetContent = useMemo(() => {
    switch (bottomSheetType) {
      case BottomSheetType.Filter:
        return (
          <FilterContent
            hasPollbyGenderFilter={
              pathname === hookPathnames.profile ? false : true
            }
            filters={tempFilters}
            toggleSelection={toggleSelection}
            toggleState={toggleState}
            openStates={openStates}
            onPressButton={() => {
              setFilters(tempFilters);
              handleDismiss();
            }}
          />
        );
      case BottomSheetType.PollSettings:
        return (
          <SettingsContent
            bottomSheetPollItem={bottomSheetPollItem}
            handleDismiss={handleDismiss}
          />
        );
      case BottomSheetType.Message:
        return (
          <MessageContent
            bottomSheetPollItem={bottomSheetPollItem}
            handleDismiss={handleDismiss}
            isVoted={bottomSheetPollItemIsVoted}
          />
        );
      case BottomSheetType.Comment:
        return (
          <CommentContent
            bottomSheetPollItem={bottomSheetPollItem}
            handleDismiss={handleDismiss}
            isVoted={bottomSheetPollItemIsVoted}
          />
        );
      case BottomSheetType.Result:
        switch (bottomSheetPollItem?.pollType) {
          case PollType.HotOrNot:
            return (
              <ResultHotOrNot
                item={bottomSheetPollItem}
                isVoted={bottomSheetPollItemIsVoted}
                handleDismiss={handleDismiss}
                resultGender={filters.resultGender}
              />
            );
          case PollType.BestPiece:
            return (
              <ResultBestPiece
                item={bottomSheetPollItem}
                isVoted={bottomSheetPollItemIsVoted}
                handleDismiss={handleDismiss}
                resultGender={filters.resultGender}
              />
            );

          case PollType.RateIt:
            return (
              <ResultRateIt
                item={bottomSheetPollItem}
                isVoted={bottomSheetPollItemIsVoted}
                handleDismiss={handleDismiss}
                resultGender={filters.resultGender}
              />
            );
          case PollType.Competition:
            return (
              <ResultCompetition
                item={bottomSheetPollItem}
                isVoted={bottomSheetPollItemIsVoted}
                handleDismiss={handleDismiss}
                resultGender={filters.resultGender}
              />
            );
          default:
            return null;
        }
    }
  }, [bottomSheetType, bottomSheetPollItem, bottomSheetPollItemIsVoted, filters.resultGender]);

  const refetch = useCallback(async () => {
    setRefreshing(true);
    try {
      const newData = [...fetchedPollData]; // Yeni veriyi çek
      setFetchedPollData(newData); // State’i güncelle
    } catch (error) {
      console.error("Veri çekme hatası:", error);
    } finally {
      setRefreshing(false);
    }
  }, []);

  const openFilters = () => {
    setBottomSheetType(BottomSheetType.Filter);
  };

  return  (
    <GestureHandlerRootView style={[styles.container, { backgroundColor }]}>
      {pathname === hookPathnames.home ? (
        <AnimatedHeader setOpenFilters={openFilters} translateY={translateY} contentOpacity={contentOpacity} />
      ) : (
        <Header
          title={""}
          onPressBack={() => {
            if (prevPollData) {               
              setFetchedPollData(prevPollData);
              setPrevPollData(null);
            }
          }}
          icon={<Filter color={textColor} />}
          onPressIcon={openFilters}
        />
      )}
      <Animated.FlatList
        ref={flatListRef as React.RefObject<FlatList<Poll>>}
        initialNumToRender={1} // İlk item'ın görünmesini garanti altına al
        maxToRenderPerBatch={5} // Her seferinde 5 öğe render et
        windowSize={5} // Görünenin biraz üstü ve altını yükle
        removeClippedSubviews={true} // Ekran dışındaki öğeleri unmount et
        onScroll={onScroll}
        scrollEventThrottle={16}
        ListHeaderComponent={isVoteRequired ? <ProgressBar /> : null}
        showsVerticalScrollIndicator={false}
        data={fetchedPollData}
        renderItem={renderPollItem}
        keyExtractor={(item) => item.id.toString()}
        disableScrollViewPanResponder={true}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        style={{ paddingTop: pathname === hookPathnames.home ? 45 : 0 }}
        refreshing={refreshing} // Pull to refresh desteği için
        onRefresh={refetch}

      />

     {bottomSheetType && BottomSheetContent &&  <CustomBottomSheet
        ref={bottomSheetModalRef}
        containerStyle={styles.contentContainer}
        onDismiss={handleDismiss}
      >
        {BottomSheetContent}
      </CustomBottomSheet>}
    </GestureHandlerRootView>
  );
}
