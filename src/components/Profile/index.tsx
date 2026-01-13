import Header from "@/components/Headers/BasicHeader";
import {
    View,
    Text,
    StyleSheet,
    useWindowDimensions,
    Pressable,
} from "react-native";
import Hamburger from "@/assets/icons/hamburger.svg";
import { useThemeColor } from "@/hooks/useThemeColor";
import { routerPathnames } from "@/utils/constants/routes";
import { router } from "expo-router";
import { userData } from "@/utils/mockData";
import { Image } from "expo-image";
import RandomGirl from "@/assets/images/randomGirl.png";
import GridPoll from "@/components/Polls/GridPoll";
import ProfileStats from "./ProfileStats";
import { SceneMap, TabView } from "react-native-tab-view";
import { useState } from "react";
import ProfileTabBar from "./ProfileTabBar";
import TrophyIcon from "@/assets/icons/trophy.svg";
import GridIcon from "@/assets/icons/grid.svg";
import TrophyFilledIcon from "@/assets/icons/trophy-fill.svg";
import GridFilledIcon from "@/assets/icons/grid-fill.svg";
import ResponsesIcon from "@/assets/icons/responses.svg";
import ResponsesFillIcon from "@/assets/icons/responses-fill.svg";

export default function ProfileComponent() {
    const textColor = useThemeColor("text");
    const background = useThemeColor("background");
    const buttonBackground = useThemeColor("pollChoiceBackground");
    const buttonFollowBackground = useThemeColor("rateColor");
    const buttonText = useThemeColor("buttonText");

    const [index, setIndex] = useState(0);
    const [isFollowed, setIsFollowed] = useState(false);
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

            <View style={styles.profileRow}>
                <Image source={RandomGirl} contentFit="cover" style={styles.avatar} />

                <View style={styles.profileContent}>
                    <ProfileStats
                        textColor={textColor}
                        stats={[
                            { value: 15, label: "anket" },
                            { value: 15, label: "takipçi" },
                            { value: 15, label: "takip" },
                        ]}
                    />

                    {isOtherProfile ? (
                        <View style={styles.actionRow}>
                            <Pressable
                                onPress={() => setIsFollowed(prev => !prev)}

                                style={[
                                    styles.editButton,
                                    styles.flexButton,
                                    { backgroundColor: isFollowed ? buttonBackground : buttonFollowBackground },
                                ]}
                            >
                                <Text style={[styles.editButtonText, { color: isFollowed ? textColor : textColor }]}>
                                    {isFollowed ? "Takibi Bırak" : "Takip Et"}
                                </Text>
                            </Pressable>

                            <Pressable
                                style={[
                                    styles.editButton,
                                    styles.flexButton,
                                    { backgroundColor: buttonBackground },
                                ]}
                            >
                                <Text style={[styles.editButtonText, { color: textColor }]}>
                                    Mesaj
                                </Text>
                            </Pressable>
                        </View>
                    ) : (
                        <Pressable
                            style={[
                                styles.editButton,
                                { backgroundColor: buttonBackground },
                            ]}
                        >
                            <Text style={[styles.editButtonText, { color: textColor }]}>
                                Düzenle
                            </Text>
                        </Pressable>
                    )}
                </View>
            </View>

            <Text style={[styles.bioText, { color: textColor }]}>Wait for it</Text>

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

    profileRow: {
        marginTop: 10,
        marginLeft: 21,
        flexDirection: "row",
    },

    avatar: {
        width: 85,
        height: 85,
        borderRadius: 100,
    },

    profileContent: {
        flex: 1,
        marginLeft: 25,
        marginRight: 30,
    },

    actionRow: {
        flexDirection: "row",
        gap: 10,
        marginTop: 16,
    },

    flexButton: {
        flex: 1,
    },

    editButton: {
        height: 32,
        paddingVertical: 6,
        borderRadius: 10,
        justifyContent: "center",
        alignItems: "center",
    },

    editButtonText: {
        opacity: 0.6,
        fontFamily: "IBMPlexSansBold",
    },

    bioText: {
        marginTop: 20,
        marginLeft: 21,
        marginBottom: 8,
        fontFamily: "IBMPlexSansRegular",
        fontSize: 16,
    },
});
