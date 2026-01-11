import {
    FlatList,
    Dimensions,
    TouchableOpacity,
} from "react-native";
import { useState, useRef } from "react";
import { gridPollData } from "@/utils/mockData";
import { Poll } from "@/utils/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { styles } from "./Polls.styles";
import SmallGridItem from "../MediaContainer/SmallGridItem";
import { router } from "expo-router";
import { routerPathnames } from "@/utils/constants/routes";
import { debounce } from "@/utils/scripts/basicScripts";

export default function GridPoll() {
    const backgroundColor = useThemeColor("progressBarBackground");
    const borderColor = useThemeColor("borderColor");

    const [fetchedPollData, setFetchedPollData] = useState<Poll[]>(
        gridPollData
    );

    const viewabilityConfig = useRef({
        itemVisiblePercentThreshold: 50,
    }).current;

    const renderGridItem = ({ item, index }: { item: any; index: number }) => {
        return (
            <TouchableOpacity
                style={{ marginBottom: 1 }}
               onPress={debounce(() => {
                        router.push({
                          pathname: routerPathnames.singlePoll,
                          params: {
                            id: 1123123,
                          },
                        });
                      },500)}
            >
                <SmallGridItem
                    item={item}
                    size={(Dimensions.get("window").width - 2) / 3}
                />
            </TouchableOpacity>
        )
    };

    return (
        <GestureHandlerRootView style={[styles.container, { backgroundColor , borderColor, borderTopWidth: 1, paddingTop: 1 }]}>
            <FlatList
                removeClippedSubviews={true}
                showsVerticalScrollIndicator={false}
                data={fetchedPollData}
                keyExtractor={(item) => item.id.toString()}
                renderItem={renderGridItem}
                numColumns={3}
                columnWrapperStyle={{
                    justifyContent: "space-between",
                }}
                initialNumToRender={1} // İlk item'ın görünmesini garanti altına al
                viewabilityConfig={viewabilityConfig}
            />
        </GestureHandlerRootView>
    )
}
