import Header from "@/components/Headers/BasicHeader";
import { View, Text, StyleSheet, useWindowDimensions } from "react-native";
import Hamburger from "@/assets/icons/hamburger.svg";
import { useThemeColor } from "@/hooks/useThemeColor";
import { routerPathnames } from "@/utils/constants/routes";
import { router } from "expo-router";
import { userData } from "@/utils/mockData";
import GridPoll from "@/components/Polls/GridPoll";
import { TabView } from "react-native-tab-view";
import { useCallback, useRef, useState } from "react";
import ProfileTabBar from "./ProfileTabBar";
import TrophyIcon from "@/assets/icons/trophy.svg";
import GridIcon from "@/assets/icons/grid.svg";
import TrophyFilledIcon from "@/assets/icons/trophy-fill.svg";
import GridFilledIcon from "@/assets/icons/grid-fill.svg";
import ResponsesIcon from "@/assets/icons/responses.svg";
import ResponsesFillIcon from "@/assets/icons/responses-fill.svg";
import ProfileRow from "./ProfileRow";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import CustomBottomSheet from "../CustomBottomSheet";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { BottomSheetSettingsType, BottomSheetType } from "@/utils/types";
import MessageContent from "../Polls/BottomSheetContents/MessageContent";
import SettingsContent from "../Polls/BottomSheetContents/SettingsContent";

export default function ProfileComponent() {
    const textColor = useThemeColor("text");
    const background = useThemeColor("background");

    const layout = useWindowDimensions();
    const isOtherProfile = true;

    const [index, setIndex] = useState(0);
    const [routes] = useState([
        { key: "outfits", icon: GridIcon, activeIcon: GridFilledIcon },
        { key: "badges", icon: TrophyIcon, activeIcon: TrophyFilledIcon },
        { key: "votes", icon: ResponsesIcon, activeIcon: ResponsesFillIcon },
    ]);

    const bottomSheetModalRef = useRef<BottomSheetModal>(null);
    const isSheetOpenRef = useRef(false);
    const pendingOpenRef = useRef<null | { type: BottomSheetType }>(null);
    const [bottomSheetType, setBottomSheetType] =
        useState<BottomSheetType | undefined>(undefined);

    const openSheet = useCallback((type: BottomSheetType) => {
        if (isSheetOpenRef.current) {
            pendingOpenRef.current = { type };
            bottomSheetModalRef.current?.dismiss();
            return;
        }

        isSheetOpenRef.current = true;
        setBottomSheetType(type);
        bottomSheetModalRef.current?.present();
    }, []);

    const onSheetDismiss = useCallback(() => {
        if (pendingOpenRef.current) {
            const nextType = pendingOpenRef.current.type;
            pendingOpenRef.current = null;

            setBottomSheetType(nextType);
            bottomSheetModalRef.current?.present();
            return;
        }

        isSheetOpenRef.current = false;
        setBottomSheetType(undefined);
    }, []);

    const handleDismiss = useCallback(() => {
        bottomSheetModalRef.current?.dismiss();
    }, []);

    const BottomSheetContent = () => {
        switch (bottomSheetType) {
            case BottomSheetType.ProfileSettings:
                return (
                    <SettingsContent
                        type={BottomSheetSettingsType.Profile}
                        handleDismiss={handleDismiss}
                    />
                );

            case BottomSheetType.Message:
                return (
                    <MessageContent
                        id="123123"
                        handleDismiss={handleDismiss}
                    />
                );

            default:
                return <View />;
        }
    };

    const renderScene = useCallback(({ route }: any) => {
        switch (route.key) {
            case "outfits":
                return <GridPoll />;
            case "badges":
                return <GridPoll />;
            case "votes":
                return <GridPoll />;
            default:
                return null;
        }
    }, []);


    return (
        <GestureHandlerRootView style={[styles.container, { backgroundColor: background }]}>
            <Header
                containerStyle={[styles.header, { backgroundColor: background }]}
                title={userData.username}
                icon={<Hamburger width={24} height={24} color={textColor} />}
                onPressIcon={() => {
                    if (isOtherProfile) {
                        openSheet(BottomSheetType.ProfileSettings);
                    } else {
                        router.navigate(routerPathnames.settings);
                    }
                }}
            />

            <ProfileRow
                isOtherProfile={isOtherProfile}
                openSheet={openSheet}
            />

            <Text style={[styles.bioText, { color: textColor }]}>
                Wait for it
            </Text>

            <TabView
                lazy
                swipeEnabled
                removeClippedSubviews
                navigationState={{ index, routes }}
                renderScene={renderScene}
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

            <CustomBottomSheet
                ref={bottomSheetModalRef}
                containerStyle={styles.contentContainer}
                onDismiss={onSheetDismiss}
            >
                <BottomSheetContent />
            </CustomBottomSheet>
        </GestureHandlerRootView>
    );
}

const styles = StyleSheet.create({
    contentContainer: {
        paddingBottom: 20,
    },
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
