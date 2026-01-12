import { View, Text, StyleSheet } from "react-native";
import { useThemeColor } from "@/hooks/useThemeColor";
import {
  Animated,
  ViewToken,
} from "react-native";
import { useState, useCallback, useRef } from "react";

import { bestStylesData } from "@/utils/mockData";
import { BottomSheetType, Poll } from "@/utils/types";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import CustomBottomSheet from "@/components/CustomBottomSheet";
import { usePathname } from "expo-router";
import { genderTypes } from "@/utils/constants/basicConstants";
import PollItem from "@/components/Polls/PollItem";
import { PollsBottomSheetContent } from "@/components/Polls/BottomSheetContents";

const TabContent = ({ type }: any) => {
  const pathname = usePathname();
    const textColor = useThemeColor("text");
  const backgroundColor = useThemeColor("background");
  const [fetchedPollData, setFetchedPollData] = useState<Poll[]>(bestStylesData);
  const [visibleItemIds, setVisibleItemIds] = useState<number[]>([]);
  const [bottomSheetType, setBottomSheetType] = useState<BottomSheetType | "">("");
  const [bottomSheetPollItem, setBottomSheetPollItem] = useState<Poll | undefined>(undefined);
  const [bottomSheetPollItemIsVoted, setBottomSheetPollItemIsVoted] = useState(false);

  const bottomSheetModalRef = useRef<BottomSheetModal>(null);
  const isSheetOpenRef = useRef(false);
  const pendingOpenRef = useRef<null | { type: BottomSheetType }>(null);

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 50,
  }).current;

  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: Array<ViewToken> }) => {
      setVisibleItemIds(viewableItems.map((item) => item.item.id));
    },
    []
  );

  const openBottomSheet = (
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
  };

  const renderPollItem = useCallback(
    ({ item, index }: { item: Poll, index: number }) => {
      return (
        <PollItem
          visibleItemIds={visibleItemIds}
          item={item}
          isVoteRequired={false}
          openBottomSheet={openBottomSheet}
          resultGender={genderTypes}
          rank={index+1}
        />
      );
    },
    [visibleItemIds, openBottomSheet]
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

  return (
    <GestureHandlerRootView style={[styles.container, { backgroundColor }]}>
       
      <Animated.FlatList
        initialNumToRender={1}
        maxToRenderPerBatch={5}
        windowSize={5}
        removeClippedSubviews={true}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        data={fetchedPollData}
        ListHeaderComponent={  <View style={styles.timer}>
              <Text style={[styles.timerText, { color: textColor }]}>
                Kalan Zaman: 3h
              </Text>
            </View>}
        renderItem={renderPollItem}
        keyExtractor={(item) => item.id.toString()}
        disableScrollViewPanResponder={true}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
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
        />
      </CustomBottomSheet>
    </GestureHandlerRootView>
  );
};

export default TabContent;



export const styles = StyleSheet.create({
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
    fontFamily: "Sen",
  },
});

