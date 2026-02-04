import { useThemeColor } from "@/hooks/useThemeColor";
import { useState, useMemo, useCallback } from "react";
import { Platform, useWindowDimensions } from "react-native";
import { TabView, SceneRendererProps, NavigationState, Route } from "react-native-tab-view";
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

    // Custom renderScene that completely unmounts inactive tabs
    // This fixes video playback issues where multiple tabs have active videos
    const renderScene = useCallback(({ route }: SceneRendererProps & { route: Route }) => {
        const tabIndex = routes.findIndex(r => r.key === route.key);

        // Only render the active tab - others are completely unmounted
        if (tabIndex !== index) {
            return null;
        }

        return <TabContent type={route.key as "daily" | "weekly" | "monthly"} isActive={true} />;
    }, [index, routes]);

    return (
        <TabView
            style={{ backgroundColor, paddingTop: 18 }}
            lazy
            swipeEnabled={false}
            removeClippedSubviews={Platform.OS === 'ios'}
            navigationState={{ index, routes }}
            renderScene={renderScene}
            onIndexChange={setIndex}
            initialLayout={{ width: layout.width }}

            renderTabBar={(props) => { return (<FavTabBar navigationState={props.navigationState} position={props.position} setIndex={setIndex} />) }}
        />
    );
}


StylesList.displayName = "StylesList";

export default StylesList;
