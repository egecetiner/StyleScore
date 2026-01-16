import { useThemeColor } from "@/hooks/useThemeColor";
import { useState } from "react";
import { useWindowDimensions } from "react-native";
import { TabView, SceneMap } from "react-native-tab-view";
import TabContent from "./TabContent";
import FavTabBar from "../FavTabBar";

const StylesList = () => {
    const backgroundColor = useThemeColor("background");
    const layout = useWindowDimensions();
    const [index, setIndex] = useState(0);
    const [routes] = useState([
        { key: "daily", title: "Günlük" },
        { key: "weekly", title: "Haftalık" },
        { key: "monthly", title: "Aylık" },
    ]);

    // eslint-disable-next-line react/display-name
    const renderTab = (type: "daily" | "weekly" | "monthly", tabIndex: number) => () => (
        <TabContent type={type} isActive={index === tabIndex} />
    );

    return (
        <TabView
            style={{ backgroundColor, paddingTop: 18 }}
            lazy
            swipeEnabled
            removeClippedSubviews
            navigationState={{ index, routes }}
            renderScene={SceneMap({
                daily: renderTab("daily", 0),
                weekly: renderTab("weekly", 1),
                monthly: renderTab("monthly", 2),
            })}
            onIndexChange={setIndex}
            initialLayout={{ width: layout.width }}

            renderTabBar={(props) => { return (<FavTabBar navigationState={props.navigationState} position={props.position} setIndex={setIndex} />) }}
        />
    );
}


StylesList.displayName = "StylesList";

export default StylesList;
