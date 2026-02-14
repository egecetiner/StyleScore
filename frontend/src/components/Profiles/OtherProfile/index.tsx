import { View, Text, StyleSheet, useWindowDimensions, ActivityIndicator, TouchableOpacity, Platform } from "react-native";
import Hamburger from "@/assets/icons/hamburger.svg";
import { useThemeColor } from "@/hooks/useThemeColor";
import { router } from "expo-router";
import GridPoll from "@/components/Polls/GridPoll";
import { TabView } from "react-native-tab-view";
import { useCallback, useRef, useState, useMemo, useEffect } from "react";
import { useFocusEffect } from "expo-router";
import TrophyIcon from "@/assets/icons/trophy.svg";
import GridIcon from "@/assets/icons/grid.svg";
import TrophyFilledIcon from "@/assets/icons/trophy-fill.svg";
import GridFilledIcon from "@/assets/icons/grid-fill.svg";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import CustomBottomSheet from "../../CustomBottomSheet";
import { BottomSheetSettingsType, BottomSheetType, Poll } from "@/utils/types";

import SettingsContent from "../../Polls/BottomSheetContents/SettingsContent";
import OtherProfileRow from "./OtherProfileRow";
import ProfileHeader from "@/components/Headers/ProfileHeader";
import OtherProfileTabBar from "./OtherProfileTabBar";
import BadgesList from "../Badges/BadgesList";
import { useTranslation } from "react-i18next";
import ProfileFeedList from "../ProfileFeedList";
import { usePostHog } from "posthog-react-native";
import { useUserProfileById } from "@/api/queries/useUserQueries";
import { useToast } from "@/context/ToastContext";
import { useBlockStatus } from "@/api/queries/useBlockQueries";
import { useProfileContext } from "@/context/ProfileContext";

interface Props {
    userId?: string;
}

export default function OtherProfileComponent({ userId }: Props) {
    const { t } = useTranslation();
    const textColor = useThemeColor("text");
    const background = useThemeColor("background");
    const { showToast } = useToast();

    const layout = useWindowDimensions();

    const [index, setIndex] = useState(0);
    const [routes] = useState([
        { key: "outfits", icon: GridIcon, activeIcon: GridFilledIcon },
        { key: "badges", icon: TrophyIcon, activeIcon: TrophyFilledIcon },
    ]);
    const posthog = usePostHog();

    // Fetch user profile data
    const { data: userProfile, isLoading: isProfileLoading } = useUserProfileById(userId);

    // Check if current user has blocked this profile
    const { data: isBlocked } = useBlockStatus(userId);

    const handleIndexChange = useCallback((index: number) => {
        setIndex(index);
        posthog?.capture("profile_tab_switched", {
            tab_index: index,
            tab_name: routes[index].key,
            profile_type: "other",
        });
    }, [routes]);

    // Use context for view mode so it can be reset from GoProfileContent
    const { otherProfileViewMode: viewMode, setOtherProfileViewMode: setViewMode, resetOtherProfileToGrid, setCurrentViewingProfileId } = useProfileContext();
    const [selectedIndex, setSelectedIndex] = useState<number>(0);

    // Set current viewing profile ID for GoProfileContent to filter
    useEffect(() => {
        if (userId) {
            setCurrentViewingProfileId(userId);
        }
        return () => {
            setCurrentViewingProfileId(null);
        };
    }, [userId, setCurrentViewingProfileId]);

    const handleGridItemPress = useCallback((item: Poll, itemIndex: number) => {
        setSelectedIndex(itemIndex);
        setViewMode("feed");
    }, [setViewMode]);

    const handleBackToGrid = useCallback(() => {
        resetOtherProfileToGrid();
    }, [resetOtherProfileToGrid]);

    const bottomSheetModalRef = useRef<BottomSheetModal>(null);
    const isSheetOpenRef = useRef(false);
    const pendingOpenRef = useRef<null | { type: BottomSheetType }>(null);
    const [bottomSheetType, setBottomSheetType] =
        useState<BottomSheetType | undefined>(undefined);
    const [hasBeenOpened, setHasBeenOpened] = useState(false);

    const openSheet = useCallback((type: BottomSheetType) => {
        if (isSheetOpenRef.current) {
            pendingOpenRef.current = { type };
            bottomSheetModalRef.current?.dismiss();
            return;
        }

        isSheetOpenRef.current = true;
        setHasBeenOpened(true);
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
                        userId={userId}
                        isBlocked={isBlocked}
                    />
                );

            default:
                return <View />;
        }
    };

    // Map backend badges to frontend format
    const mappedBadges = useMemo(() => {
        if (!userProfile?.badges) return [];

        return userProfile.badges.map((b: any) => {
            // Map Category
            let category: any = 'Style';
            if (b.category === 'COMPETITION_CHAMPIONSHIP') category = 'Champion';
            else if (b.category === 'BEST_STYLIST') category = 'Stylist';
            else if (b.category === 'BEST_STYLES') category = 'Style';

            // Map Timeframe
            let timeframe: any = 'Daily';
            if (b.period === 'WEEKLY') timeframe = 'Weekly';
            else if (b.period === 'MONTHLY') timeframe = 'Monthly';

            return {
                id: b.id,
                category,
                timeframe,
                rank: b.placement,
                date: b.awardedAt,
            };
        });
    }, [userProfile?.badges]);

    const renderScene = useCallback(({ route }: any) => {
        switch (route.key) {
            case "outfits":
                return (
                    <GridPoll
                        onItemPress={handleGridItemPress}
                        userId={userId}
                        onPollsLoaded={setFetchedPolls}
                    />
                );
            case "badges":
                return <BadgesList badges={mappedBadges} />;
            default:
                return null;
        }
    }, [handleGridItemPress, userId, mappedBadges]);

    // Store fetched polls for the feed view
    const [fetchedPolls, setFetchedPolls] = useState<Poll[]>([]);

    // Handle profile not found (deleted account) - show toast and navigate back
    // Check after loading completes and userProfile is null
    const [isNotFound, setIsNotFound] = useState(false);

    useEffect(() => {
        if (!isProfileLoading && !userProfile && userId && !isNotFound) {
            setIsNotFound(true);
            showToast(t("profileNotFound"), { variant: "error" });

            // Delay navigation slightly to prevent crash
            setTimeout(() => {
                router.back();
            }, 300);
        }
    }, [isProfileLoading, userProfile, userId, t, showToast, isNotFound]);

    // Handle blocked profile - show toast and navigate back
    useEffect(() => {
        if ((userProfile as any)?.isBlocked) {
            showToast(t("profileNotFound"), { variant: "error" });
            router.back();
        }
    }, [userProfile, t, showToast]);

    // Loading state
    if (isProfileLoading) {
        return (
            <View style={[styles.container, { backgroundColor: background, justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color={textColor} />
            </View>
        );
    }

    // Profile not found - show loading while redirecting
    if (!userProfile || isNotFound) {
        return (
            <View style={[styles.container, { backgroundColor: background, justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color={textColor} />
            </View>
        );
    }

    // Don't render anything while redirecting blocked profile
    if ((userProfile as any)?.isBlocked) {
        return (
            <View style={[styles.container, { backgroundColor: background, justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color={textColor} />
            </View>
        );
    }

    return (
        <View style={[styles.container, { backgroundColor: background }]}>
            {/* Grid View - always mounted */}
            <View style={[styles.gridLayer, viewMode === "feed" && styles.hidden]}>
                <ProfileHeader
                    onPressBack={() => router.back()}
                    title={userProfile?.username || ""}
                    icon={<Hamburger width={24} height={24} color={textColor} />}
                    onPressIcon={() => { openSheet(BottomSheetType.ProfileSettings); }}
                />

                <OtherProfileRow
                    openSheet={openSheet}
                    userId={userId}
                    user={userProfile}
                    isBlocked={isBlocked}
                />

                {userProfile?.bio && (
                    <Text style={[styles.bioText, { color: textColor }]}>
                        {userProfile.bio}
                    </Text>
                )}
                {!userProfile?.bio && (
                    <Text style={[styles.bioText, { color: textColor }]}>
                        {t("profilePage.bioPlaceholder")}
                    </Text>
                )}

                <TabView
                    lazy
                    swipeEnabled
                    removeClippedSubviews={Platform.OS === 'ios'}
                    navigationState={{ index, routes: routes as any }}
                    renderScene={renderScene}
                    onIndexChange={handleIndexChange}
                    initialLayout={{ width: layout.width }}
                    renderTabBar={(props) => (
                        <OtherProfileTabBar
                            navigationState={props.navigationState}
                            position={props.position}
                            setIndex={handleIndexChange}
                        />
                    )}
                />

                <CustomBottomSheet
                    ref={bottomSheetModalRef}
                    containerStyle={styles.contentContainer}
                    onDismiss={onSheetDismiss}
                >
                    {hasBeenOpened && <BottomSheetContent />}
                </CustomBottomSheet>
            </View>

            {/* Feed View - overlay when active */}
            {viewMode === "feed" && (
                <View style={styles.feedLayer}>
                    <ProfileFeedList
                        data={fetchedPolls}
                        initialScrollIndex={selectedIndex}
                        onBack={handleBackToGrid}
                        isOtherProfile={true}
                        allowProfileNavigation={true}
                        headerTitle={userProfile?.username}
                    />
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    contentContainer: {
        paddingBottom: 20,
    },
    container: {
        flex: 1,
    },
    gridLayer: {
        flex: 1,
    },
    hidden: {
        opacity: 0,
        pointerEvents: "none",
        position: "absolute",
        width: "100%",
        height: "100%",
    },
    feedLayer: {
        ...StyleSheet.absoluteFillObject,
    },
    header: {
        borderWidth: 0,
        borderColor: "transparent",
    },
    bioText: {
        marginTop: 20,
        marginLeft: 21,
        marginBottom: 10,
        fontFamily: "ibmplexsans-regular",
        fontSize: 16,
    },
    blockedContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 40,
    },
    blockedText: {
        fontFamily: "sen-bold",
        fontSize: 18,
        textAlign: "center",
        marginBottom: 20,
    },
    backButton: {
        backgroundColor: "#7C3AED",
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 8,
    },
    backButtonText: {
        color: "#fff",
        fontFamily: "sen-bold",
        fontSize: 16,
    },
});


