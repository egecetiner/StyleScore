import { useThemeColor } from "@/hooks/useThemeColor";
import { useState } from "react";
import { useWindowDimensions, StyleSheet } from "react-native";
import { TabView, SceneMap } from "react-native-tab-view";
import TabContent from "./TabContent";
import FavTabBar from "../FavTabBar";

const ChampionsList = () => {
    const backgroundColor = useThemeColor("background");
    const layout = useWindowDimensions();
    const [index, setIndex] = useState(0);
    const [routes] = useState([
        { key: "daily", title: "Günlük" },
        { key: "weekly", title: "Haftalık" },
        { key: "monthly", title: "Aylık" },
    ]);

    // eslint-disable-next-line react/display-name
    const renderTab = (type: "daily" | "weekly" | "monthly") => () => (
        <TabContent type={type} />
    );

    return (
        <TabView
            style={[styles.tabView, { backgroundColor }]}
            lazy
            swipeEnabled
            removeClippedSubviews
            navigationState={{ index, routes }}
            renderScene={SceneMap({
                daily: renderTab("daily"),
                weekly: renderTab("weekly"),
                monthly: renderTab("monthly"),
            })}
            onIndexChange={setIndex}
            initialLayout={{ width: layout.width }}

            renderTabBar={(props) => { return (<FavTabBar navigationState={props.navigationState} position={props.position} setIndex={setIndex} />) }}
        />
    );
}

const styles = StyleSheet.create({
    tabView: {
        paddingTop: 18,
    },
});

export default ChampionsList;
