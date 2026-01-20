import { View, Text, StyleSheet, Animated, ViewToken, Dimensions } from "react-native";
import { FlashList, AnimatedFlashList } from "@shopify/flash-list";
import { useThemeColor } from "@/hooks/useThemeColor";
import React, { useState, useCallback, useRef } from "react";

import { bestStylesData } from "@/utils/mockData";
import { BottomSheetType, Poll } from "@/utils/types";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import CustomBottomSheet from "@/components/CustomBottomSheet";
import { usePathname } from "expo-router";
import { genderTypes } from "@/utils/constants/basicConstants";
import PollItem from "@/components/Polls/PollItem";
import { PollsBottomSheetContent } from "@/components/Polls/BottomSheetContents";
import { useTranslation } from "react-i18next";


const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

const TabContent = ({ type, isActive }: { type: any; isActive: boolean }) => {
  const pathname = usePathname();
  const textColor = useThemeColor("text");
  const backgroundColor = useThemeColor("background");
  const borderColor = useThemeColor("borderColor");
  const { t } = useTranslation();

  const colors = React.useMemo(() => ({
    borderColor,
    text: textColor
  }), [borderColor, textColor]);

  const [fetchedPollData] = useState<Poll[]>(bestStylesData as any);
  const [visibleItemIds, setVisibleItemIds] = useState<number[]>([]);
  const [bottomSheetType, setBottomSheetType] = useState<BottomSheetType | "">("");
  const [bottomSheetPollItem, setBottomSheetPollItem] = useState<Poll | undefined>(undefined);
  const [bottomSheetPollItemIsVoted, setBottomSheetPollItemIsVoted] = useState(false);

  const bottomSheetModalRef = useRef<BottomSheetModal>(null);
  const isSheetOpenRef = useRef(false);
  const pendingOpenRef = useRef<null | { type: BottomSheetType }>(null);

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 50,
    minimumViewTime: 100,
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
    ({ item, index }: { item: Poll, index: number }) => {
      return (
        <PollItem
          visibleItemIds={visibleItemIds}
          item={item as any}
          isVoteRequired={false}
          openBottomSheet={openBottomSheet}
          resultGender={genderTypes}
          rank={index + 1}
          isTabActive={isActive}
          colors={colors}
        />
      );
    },
    [visibleItemIds, openBottomSheet, isActive, colors]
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
    <View style={[styles.container, { backgroundColor }]}>

      <AnimatedFlashList
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        data={fetchedPollData}
        ListHeaderComponent={<View style={styles.timer}>
          <Text style={[styles.timerText, { color: textColor }]}>
            {t("common.remainingTime", { time: "3h" })}
          </Text>
        </View>}
        renderItem={renderPollItem}
        keyExtractor={(item) => item.id.toString()}
        disableScrollViewPanResponder={true}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        // @ts-ignore
        estimatedItemSize={400}
        drawDistance={400}
        estimatedListSize={{
          height: SCREEN_HEIGHT,
          width: SCREEN_WIDTH
        }}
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
    </View>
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
    fontFamily: "sen-regular",
  },
});

