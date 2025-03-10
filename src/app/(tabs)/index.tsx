import { StyleSheet, View, FlatList, ViewToken } from "react-native";
import { useState, useMemo, useCallback, useRef, useEffect } from "react";

import ProgressBar from "@/components/ProgressBar";
import HotOrNot from "@/components/HotOrNot";
import BestPiece from "@/components/BestPiece";
import RateIt from "@/components/RateIt";
import Competition from "@/components/Competition";

import { pollData } from "@/utils/mockData";
import { PollType, Poll } from "@/utils/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import {  usePathname } from "expo-router";
import { useAppContext } from "@/context/AppContext";

export default function Polls() {
  const [visibleItemIds, setVisibleItemIds] = useState<number[]>([]);
  const backgroundColor = useThemeColor("background");
   const pathname = usePathname();
   const { openFilters, setOpenFilters } = useAppContext();
 console.log(openFilters)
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
      const isVisible = visibleItemIds.includes(item.id) && pathname === "/" ;

      switch (item.pollType) {
        case PollType.HotOrNot:
          return (
            <HotOrNot item={item} isVisible={isVisible} isVoteRequired={true} />
          );
        case PollType.BestPiece:
          return (
            <BestPiece
              item={item}
              isVisible={isVisible}
              isVoteRequired={true}
            />
          );
        case PollType.RateIt:
          return <RateIt item={item} isVisible={isVisible} />;
        case PollType.Competition:
          return <Competition item={item} isVisible={isVisible} />;
        default:
          return null;
      }
    },
    [visibleItemIds, pathname]
  );

  const memoizedPollData = useMemo(() => pollData as Poll[], []);

  return (
    <View style={[styles.container, { backgroundColor: backgroundColor }]}>
      <FlatList
        ListHeaderComponent={<ProgressBar />}
        showsVerticalScrollIndicator={false}
        data={memoizedPollData}
        renderItem={renderPollItem}
        keyExtractor={(item) => item.id.toString()}
        disableScrollViewPanResponder={true}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
