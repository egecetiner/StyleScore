import { StyleSheet, View, FlatList, ViewToken } from "react-native";
import { useState, useCallback, useRef, useEffect } from "react";
import { usePathname } from "expo-router";
import { pollData } from "@/utils/mockData";
import { Poll } from "@/utils/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import PollItem from "@/components/Polls/PollItem";

export default function MyPolls() {
  const [visibleItemIds, setVisibleItemIds] = useState<number[]>([]);
  const [myPollsData, setMyPollsData] = useState<any[]>([]);
  const background = useThemeColor("background");
  const pathname = usePathname();
  useEffect(() => {
    fetchDataType();
  }, []);

  const fetchDataType = () => {
    setMyPollsData(pollData);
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
