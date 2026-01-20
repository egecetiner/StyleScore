import {
    Dimensions,
    TouchableOpacity,
    View,
} from "react-native";
import { useState, useRef, useCallback } from "react";
import { gridPollData } from "@/utils/mockData";
import { Poll } from "@/utils/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import { styles } from "./Polls.styles";
import SmallGridItem from "../MediaContainer/SmallGridItem";
import { router } from "expo-router";
import { routerPathnames } from "@/utils/constants/routes";
import { FlashList } from "@shopify/flash-list";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

interface GridPollProps {
    onItemPress?: (item: Poll, index: number) => void;
}

export default function GridPoll({ onItemPress }: GridPollProps) {
    const backgroundColor = useThemeColor("progressBarBackground");
    const borderColor = useThemeColor("borderColor");

    const [fetchedPollData] = useState<Poll[]>(
        gridPollData as any
    );

    const viewabilityConfig = useRef({
        itemVisiblePercentThreshold: 50,
        minimumViewTime: 100,
    }).current;

    const renderGridItem = useCallback(({ item, index }: { item: any; index: number }) => {
        return (
            <TouchableOpacity
                style={styles.gridItemContainer}
                onPress={() => {
                    if (onItemPress) {
                        onItemPress(item, index);
                    } else {
                        router.navigate({
                            pathname: routerPathnames.singlePoll,
                            params: {
                                id: 1123123,
                            },
                        });
                    }
                }}
            >
                <SmallGridItem
                    item={item}
                    size={(Dimensions.get("window").width - 2) / 3}
                />
            </TouchableOpacity>
        )
    }, [onItemPress]);

    return (
        <View style={[styles.container, styles.gridContainer, { backgroundColor, borderColor }]}>
            <FlashList
                showsVerticalScrollIndicator={false}
                data={fetchedPollData}
                keyExtractor={(item) => item.id.toString()}
                renderItem={renderGridItem}
                numColumns={3}
                // columnWrapperStyle not supported in FlashList for numColumns, 
                // but usually handled automatically. If styling needed, wrap items.
                // removeClippedSubviews is default
                // @ts-ignore
                estimatedItemSize={150}
                drawDistance={400}
                estimatedListSize={{
                    height: SCREEN_HEIGHT,
                    width: SCREEN_WIDTH
                }}
                viewabilityConfig={viewabilityConfig}
            />
        </View>
    )
}

