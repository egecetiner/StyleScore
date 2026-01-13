import Header from "@/components/Headers/BasicHeader";
import { View, Text, StyleSheet, useWindowDimensions } from "react-native";
import Hamburger from "@/assets/icons/hamburger.svg";
import { useThemeColor } from "@/hooks/useThemeColor";
import { routerPathnames } from "@/utils/constants/routes";
import { router } from "expo-router";
import { userData } from "@/utils/mockData";
import GridPoll from "@/components/Polls/GridPoll";
import { SceneMap, TabView } from "react-native-tab-view";
import { useState } from "react";
import ProfileTabBar from "./ProfileTabBar";
import TrophyIcon from "@/assets/icons/trophy.svg";
import GridIcon from "@/assets/icons/grid.svg";
import TrophyFilledIcon from "@/assets/icons/trophy-fill.svg";
import GridFilledIcon from "@/assets/icons/grid-fill.svg";
import ResponsesIcon from "@/assets/icons/responses.svg";
import ResponsesFillIcon from "@/assets/icons/responses-fill.svg";
import ProfileRow from "./ProfileRow";

export default function ProfileComponent() {
    const textColor = useThemeColor("text");
    const background = useThemeColor("background");

    const [index, setIndex] = useState(0);
    const [routes] = useState([
        { key: "outfits", icon: GridIcon, activeIcon: GridFilledIcon },
        { key: "badges", icon: TrophyIcon, activeIcon: TrophyFilledIcon },
        { key: "votes", icon: ResponsesIcon, activeIcon: ResponsesFillIcon },
    ]);

    const layout = useWindowDimensions();
    const isOtherProfile = true;

    return (
        <View style={[styles.container, { backgroundColor: background }]}>
            <Header
                containerStyle={[styles.header, { backgroundColor: background }]}
                title={userData.username}
                icon={<Hamburger width={24} height={24} color={textColor} />}
                onPressIcon={() => router.navigate(routerPathnames.settings)}
            />

            <ProfileRow isOtherProfile={isOtherProfile} />

            <Text style={[styles.bioText, { color: textColor }]}>
                Wait for it
            </Text>

            <TabView
                lazy
                swipeEnabled
                removeClippedSubviews
                navigationState={{ index, routes }}
                renderScene={SceneMap({
                    outfits: () => <GridPoll />,
                    badges: () => <GridPoll />,
                    votes: () => <GridPoll />,
                })}
                onIndexChange={setIndex}
                initialLayout={{ width: layout.width }}
                renderTabBar={(props) => (
                    <ProfileTabBar
                        navigationState={props.navigationState}
                        position={props.position}
                        setIndex={setIndex}
                    />
                )}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },

    header: {
        borderWidth: 0,
        borderColor: "transparent",
    },

    bioText: {
        marginTop: 20,
        marginLeft: 21,
        marginBottom: 8,
        fontFamily: "IBMPlexSansRegular",
        fontSize: 16,
    },
});
