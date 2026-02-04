import { useThemeColor } from "@/hooks/useThemeColor";
import { useState, useMemo } from "react";
import { useWindowDimensions, StyleSheet, Platform } from "react-native";
import { TabView, SceneMap } from "react-native-tab-view";
import TabContent from "./TabContent";
import FavTabBar from "../FavTabBar";
import { useTranslation } from "react-i18next";

const ChampionsList = () => {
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
    const renderTab = (type: "daily" | "weekly" | "monthly") => () => (
        <TabContent type={type} />
    );

    return (
        <TabView
            style={[styles.tabView, { backgroundColor }]}
            lazy
            swipeEnabled={false}
            removeClippedSubviews={Platform.OS === 'ios'}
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
