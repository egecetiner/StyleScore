import { StyleSheet, View, FlatList, ViewToken } from "react-native";
import { useState, useCallback, useRef, useEffect } from "react";
import { useLocalSearchParams } from "expo-router";
import HotOrNot from "@/components/HotOrNot";
import BestPiece from "@/components/BestPiece";
import { pollData } from "@/utils/mockData";
import { PollType, Poll } from "@/utils/types";
import FavRateIt from "@/components/RateIt/FavRateIt";
import FavCompetition from "@/components/Competition/FavCompetition";
import { useThemeColor } from "@/hooks/useThemeColor";

export default function Details() {
    const [visibleItemIds, setVisibleItemIds] = useState<number[]>([]);
    const [favoriteData, setFavoriteData] = useState<any[]>([]);
    const background = useThemeColor('background');

    const params = useLocalSearchParams();

    useEffect(() => {
        fetchDataType()
    }, []);

    const fetchDataType = () => {
        //burada datayı fetchleyip array haline getircek
        switch (params.type) {
            case PollType.HotOrNot:
                setFavoriteData(pollData.filter(poll => poll.pollType === PollType.HotOrNot))
                break;
            case PollType.BestPiece:
                setFavoriteData(pollData.filter(poll => poll.pollType === PollType.BestPiece))
                break
            case PollType.RateIt:
                setFavoriteData(pollData.filter(poll => poll.pollType === PollType.RateIt))
                break
            case PollType.Competition:
                setFavoriteData(pollData.filter(poll => poll.pollType === PollType.Competition))
                break
            default:
                break
        }
    }

    const viewabilityConfig = useRef({
        itemVisiblePercentThreshold: 50,
    }).current;

    const onViewableItemsChanged = useRef(({ viewableItems }: {
        viewableItems: Array<ViewToken>;
    }) => {
        const currentlyVisibleIds = viewableItems.map((viewableItem) => {
            return viewableItem.item.id;
        });
        setVisibleItemIds(currentlyVisibleIds);
    }).current;



    const renderPollItem = useCallback(
        ({ item, index }: { item: Poll, index: number }) => {
            const isVisible = visibleItemIds.includes(item.id);

            switch (item.pollType) {
                case PollType.HotOrNot:
                    return <HotOrNot item={item} isVisible={isVisible} isVoteRequired={false} indexPoll={index} />;
                case PollType.BestPiece:
                    return <BestPiece item={item} isVisible={isVisible} isVoteRequired={false} indexPoll={index} />;
                case PollType.RateIt:
                    return <FavRateIt item={item} isVisible={isVisible} isVoteRequired={false}
                        indexPoll={index} />;
                case PollType.Competition:
                    return (
                        <FavCompetition
                            item={item} isVisible={isVisible} isVoteRequired={false}
                            indexPoll={index}
                        />
                    );
                default:
                    return null;
            }
        },
        [visibleItemIds]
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