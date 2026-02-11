import { Text, StyleSheet, useWindowDimensions, View, Platform } from "react-native";
import { TabView, Route } from "react-native-tab-view";
import { useCallback, useState, useMemo } from "react";
import { router, useFocusEffect } from "expo-router";
import { useTranslation } from "react-i18next";

import Hamburger from "@/assets/icons/hamburger.svg";
import TrophyIcon from "@/assets/icons/trophy.svg";
import GridIcon from "@/assets/icons/grid.svg";
import TrophyFilledIcon from "@/assets/icons/trophy-fill.svg";
import GridFilledIcon from "@/assets/icons/grid-fill.svg";
import ResponsesIcon from "@/assets/icons/responses.svg";
import ResponsesFillIcon from "@/assets/icons/responses-fill.svg";
import { Ionicons } from "@expo/vector-icons";

import { useThemeColor } from "@/hooks/useThemeColor";
import { routerPathnames } from "@/utils/constants/routes";
import { Poll } from "@/utils/types";

import GridPoll from "@/components/Polls/GridPoll";
import VotedPollsGrid from "@/components/Polls/VotedPollsGrid";
import ProfileHeader from "../../Headers/ProfileHeader";
import ProfileRow from "./ProfileRow";
import ProfileTabBar from "./ProfileTabBar";
import BadgesList from "../Badges/BadgesList";
import ProfileFeedList from "../ProfileFeedList";
import { useAuthContext } from "@/context/AuthContext";
import { useProfileContext } from "@/context/AppContext";
import { usePostHog } from "posthog-react-native";
import { FC } from "react";
import { SvgProps } from "react-native-svg";
import { useUnreadNotificationCount } from "@/api/queries/useNotificationQueries";

type ProfileRoute = Route & {
  iconComponent: FC<SvgProps>;
  activeIconComponent: FC<SvgProps>;
};

export default function ProfileComponent() {
  const { t } = useTranslation();
  const textColor = useThemeColor("text");
  const background = useThemeColor("background");
  const layout = useWindowDimensions();

  const [index, setIndex] = useState(0);
  const [tabKey, setTabKey] = useState(0);
  const [routes] = useState<ProfileRoute[]>([
    { key: "outfits", iconComponent: GridIcon, activeIconComponent: GridFilledIcon },
    { key: "badges", iconComponent: TrophyIcon, activeIconComponent: TrophyFilledIcon },
    { key: "votes", iconComponent: ResponsesIcon, activeIconComponent: ResponsesFillIcon },
  ]);

  const { user, userData } = useAuthContext();
  const { profileViewMode, setProfileViewMode } = useProfileContext();
  const posthog = usePostHog();
  const { data: unreadCount = 0, refetch: refetchUnreadCount } = useUnreadNotificationCount();

  // Use context viewMode
  const viewMode = profileViewMode;
  const setViewMode = setProfileViewMode;

  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  // Separate states for different lists to avoid overwriting
  const [outfitPolls, setOutfitPolls] = useState<Poll[]>([]);
  const [votedPolls, setVotedPolls] = useState<Poll[]>([]);

  // Pagination state
  const [outfitPagination, setOutfitPagination] = useState({
    loadMore: () => { },
    hasMore: false,
    isLoading: false
  });
  const [votedPagination, setVotedPagination] = useState({
    loadMore: () => { },
    hasMore: false,
    isLoading: false
  });

  // Reset tab to outfits (index 0) when entering profile screen
  // Increment tabKey to force TabView remount without animation
  useFocusEffect(
    useCallback(() => {
      // On focus (entering profile): reset to outfits tab instantly
      setIndex(0);
      setViewMode("grid");
      setTabKey(prev => prev + 1); // Force remount for instant switch

      // Refetch unread notification count
      refetchUnreadCount();
    }, [refetchUnreadCount])
  );

  // Callback when GridPoll loads/updates polls
  const handleOutfitPollsLoaded = useCallback((polls: Poll[]) => {
    setOutfitPolls(polls);
  }, []);

  const handleOutfitPaginationInfo = useCallback((info: { loadMore: () => void; hasMore: boolean; isLoading: boolean }) => {
    setOutfitPagination(info);
  }, []);

  const handleVotedPollsLoaded = useCallback((polls: Poll[]) => {
    setVotedPolls(polls);
  }, []);

  const handleVotedPaginationInfo = useCallback((info: { loadMore: () => void; hasMore: boolean; isLoading: boolean }) => {
    setVotedPagination(info);
  }, []);

  const handleGridItemPress = useCallback((item: Poll, itemIndex: number) => {
    setSelectedIndex(itemIndex);
    setViewMode("feed");
  }, []);

  const handleBackToGrid = useCallback(() => {
    setViewMode("grid");
  }, []);

  // Map backend badges to frontend format
  const mappedBadges = useMemo(() => {
    if (!userData?.badges) return [];

    return userData.badges.map((b: any) => {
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
  }, [userData?.badges]);

  const renderScene = useCallback(({ route }: any) => {
    switch (route.key) {
      case "outfits":
        return <GridPoll onItemPress={handleGridItemPress} onPollsLoaded={handleOutfitPollsLoaded} onPaginationInfo={handleOutfitPaginationInfo} />;
      case "badges":
        return <BadgesList badges={mappedBadges} />;
      case "votes":
        return <VotedPollsGrid onItemPress={handleGridItemPress} onPollsLoaded={handleVotedPollsLoaded} isActive={index === 2} onPaginationInfo={handleVotedPaginationInfo} />;
      default:
        return null;
    }
  }, [handleGridItemPress, handleOutfitPollsLoaded, handleVotedPollsLoaded, mappedBadges, index, handleOutfitPaginationInfo, handleVotedPaginationInfo]);

  const handleIndexChange = useCallback((index: number) => {
    setIndex(index);
    posthog?.capture("profile_tab_switched", {
      tab_index: index,
      tab_name: routes[index].key,
      profile_type: "own",
    });
  }, [routes]);

  // Determine which polls to show in feed based on active tab
  const feedData = useMemo(() => {
    if (index === 2) return votedPolls;
    return outfitPolls;
  }, [index, votedPolls, outfitPolls]);

  const activePagination = useMemo(() => {
    if (index === 2) return votedPagination;
    return outfitPagination;
  }, [index, votedPagination, outfitPagination]);

  const notificationBellIcon = (
    <View>
      <Ionicons name="notifications-outline" size={24} color={textColor} />
      {unreadCount > 0 && (
        <View style={styles.notificationBadge} />
      )}
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: background }]}>
      {/* Grid View - always mounted */}
      <View style={[styles.gridLayer, viewMode === "feed" && styles.hidden]}>
        <ProfileHeader
          title={userData?.username || ""}
          icon={<Hamburger width={24} height={24} color={textColor} />}
          onPressIcon={() => {
            router.navigate(routerPathnames.settings);
          }}
          secondaryIcon={notificationBellIcon}
          onPressSecondaryIcon={() => {
            router.navigate(routerPathnames.notifications);
          }}
        />

        <ProfileRow />

        <Text style={[styles.bioText, { color: textColor, opacity: userData?.bio ? 1 : 0.5 }]}>
          {userData?.bio || t("emptyBio")}
        </Text>

        <TabView<ProfileRoute>
          key={tabKey}
          lazy
          swipeEnabled
          removeClippedSubviews={Platform.OS === 'ios'}
          navigationState={{ index, routes }}
          renderScene={renderScene}
          onIndexChange={handleIndexChange}
          initialLayout={{ width: layout.width }}
          renderTabBar={(props) => (
            <ProfileTabBar
              navigationState={props.navigationState}
              position={props.position}
              setIndex={handleIndexChange}
            />
          )}
        />
      </View>

      {/* Feed View - overlay when active */}
      {viewMode === "feed" && (
        <View style={styles.feedLayer}>
          <ProfileFeedList
            data={feedData}
            initialScrollIndex={selectedIndex}
            onBack={handleBackToGrid}
            allowProfileNavigation={index === 2}
            headerTitle={index === 2 ? t("votedPolls") : t("myPolls")}
            onLoadMore={activePagination.loadMore}
            hasMore={activePagination.hasMore}
            isLoadingMore={activePagination.isLoading}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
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
  bioText: {
    marginTop: 20,
    marginLeft: 21,
    marginBottom: 10,
    fontFamily: "ibmplexsans-regular",
    fontSize: 16,
  },
  notificationBadge: {
    position: "absolute",
    top: 3,
    right: 3,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: "#E74C4C",
  },
});


