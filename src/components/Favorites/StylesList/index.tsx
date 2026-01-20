import { useThemeColor } from "@/hooks/useThemeColor";
import { useState, useMemo } from "react";
import { useWindowDimensions } from "react-native";
import { TabView, SceneMap } from "react-native-tab-view";
import TabContent from "./TabContent";
import FavTabBar from "../FavTabBar";
import { useTranslation } from "react-i18next";

const StylesList = () => {
    const backgroundColor = useThemeColor("background");
    const layout = useWindowDimensions();
    const { t } = useTranslation();
    const [index, setIndex] = useState(0);

    const routes = useMemo(() => [
        { key: "daily", title: t("common.daily") },
        { key: "weekly", title: t("common.weekly") },
        { key: "monthly", title: t("common.monthly") },
    ], [t]);

    // eslint-disable-next-line react/display-name
    const renderTab = (type: "daily" | "weekly" | "monthly", tabIndex: number) => () => (
        <TabContent type={type} isActive={index === tabIndex} />
    );

    return (
        <TabView
            style={{ backgroundColor, paddingTop: 18 }}
            lazy
            swipeEnabled={false}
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
