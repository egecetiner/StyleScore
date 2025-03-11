import { StyleSheet, View, FlatList, ViewToken } from "react-native";
import { useState, useCallback, useRef, useEffect } from "react";
import { useLocalSearchParams, usePathname } from "expo-router";
import { pollData } from "@/utils/mockData";
import { PollType, Poll } from "@/utils/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import PollItem from "@/components/Polls/PollItem";

export default function Details() {
  const [visibleItemIds, setVisibleItemIds] = useState<number[]>([]);
  const [favoriteData, setFavoriteData] = useState<any[]>([]);
  const background = useThemeColor("background");
  const pathname = usePathname();
  const params = useLocalSearchParams();
  useEffect(() => {
    fetchDataType();
  }, []);

  const fetchDataType = () => {
    //burada datayı fetchleyip array haline getircek
    switch (params.type) {
      case PollType.HotOrNot:
        setFavoriteData(
          pollData.filter((poll) => poll.pollType === PollType.HotOrNot)
        );
        break;
      case PollType.BestPiece:
        setFavoriteData(
          pollData.filter((poll) => poll.pollType === PollType.BestPiece)
        );
        break;
      case PollType.RateIt:
        setFavoriteData(
          pollData.filter((poll) => poll.pollType === PollType.RateIt)
        );
        break;
      case PollType.Competition:
        setFavoriteData(
          pollData.filter((poll) => poll.pollType === PollType.Competition)
        );
        break;
      default:
        break;
    }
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
      return (
        <PollItem
          visibleItemIds={visibleItemIds}
          item={item}
          pathname={pathname}
          isVoteRequired={false}
        />
      );
    },
    [visibleItemIds, pathname]
  );

  return (
    <View style={[styles.container, { backgroundColor: background }]}>
      <FlatList
        showsVerticalScrollIndicator={false}
        data={favoriteData}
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
