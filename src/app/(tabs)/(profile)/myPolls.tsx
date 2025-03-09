import { StyleSheet, View, FlatList, ViewToken } from "react-native";
import { useState, useCallback, useRef, useEffect } from "react";
import { usePathname } from "expo-router";
import HotOrNot from "@/components/HotOrNot";
import BestPiece from "@/components/BestPiece";
import { pollData } from "@/utils/mockData";
import { PollType, Poll } from "@/utils/types";
import FavRateIt from "@/components/RateIt/FavRateIt";
import FavCompetition from "@/components/Competition/FavCompetition";
import { useThemeColor } from "@/hooks/useThemeColor";

export default function MyPolls() {
  const [visibleItemIds, setVisibleItemIds] = useState<number[]>([]);
  const [myPollsData, setMyPollsData] = useState<any[]>([]);
  const background = useThemeColor("background");
  const pathname = usePathname();
  useEffect(() => {
    fetchDataType();
  }, []);

  const fetchDataType = () => {
    setMyPollsData(
        pollData
      );
  };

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
      const isVisible = visibleItemIds.includes(item.id) && pathname=== "/myPolls";
      
      switch (item.pollType) {
        case PollType.HotOrNot:
          return (
            <HotOrNot
              item={item}
              isVisible={isVisible}
              isVoteRequired={false}
            />
          );
        case PollType.BestPiece:
          return (
            <BestPiece
              item={item}
              isVisible={isVisible}
              isVoteRequired={false}
            />
          );
        case PollType.RateIt:
          return (
            <FavRateIt
              item={item}
              isVisible={isVisible}
            />
          );
        case PollType.Competition:
          return (
            <FavCompetition
              item={item}
              isVisible={isVisible}
            />
          );
        default:
          return null;
      }
    },
    [visibleItemIds, pathname]
  );

  return (
    <View style={[styles.container, { backgroundColor: background }]}>
      <FlatList
        showsVerticalScrollIndicator={false}
        data={myPollsData}
        renderItem={renderPollItem}
        keyExtractor={(item) => item.id.toString()}
        disableScrollViewPanResponder={true}
        nestedScrollEnabled={true}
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
