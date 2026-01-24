import { Text, StyleSheet, useWindowDimensions, View } from "react-native";
import { TabView } from "react-native-tab-view";
import { useCallback, useState, useRef, useMemo } from "react";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { useFocusEffect } from "@react-navigation/native";

import Hamburger from "@/assets/icons/hamburger.svg";
import TrophyIcon from "@/assets/icons/trophy.svg";
import GridIcon from "@/assets/icons/grid.svg";
import TrophyFilledIcon from "@/assets/icons/trophy-fill.svg";
import GridFilledIcon from "@/assets/icons/grid-fill.svg";
import ResponsesIcon from "@/assets/icons/responses.svg";
import ResponsesFillIcon from "@/assets/icons/responses-fill.svg";

import { useThemeColor } from "@/hooks/useThemeColor";
import { routerPathnames } from "@/utils/constants/routes";
import { userData as mockUserData } from "@/utils/mockData";
import { Poll } from "@/utils/types";

import GridPoll from "@/components/Polls/GridPoll";
import ProfileHeader from "../../Headers/ProfileHeader";
import ProfileRow from "./ProfileRow";
import ProfileTabBar from "./ProfileTabBar";
import BadgesList from "../Badges/BadgesList";
import ProfileFeedList from "../ProfileFeedList";
import { useAuthContext } from "@/context/AuthContext";
import { usePostHog } from "posthog-react-native";

export default function ProfileComponent() {
  const { t } = useTranslation();
  const textColor = useThemeColor("text");
  const background = useThemeColor("background");
  const layout = useWindowDimensions();

  const [index, setIndex] = useState(0);
  const [routes] = useState([
    { key: "outfits", icon: GridIcon, activeIcon: GridFilledIcon },
    { key: "badges", icon: TrophyIcon, activeIcon: TrophyFilledIcon },
    { key: "votes", icon: ResponsesIcon, activeIcon: ResponsesFillIcon },
  ]);

  const { user, userData } = useAuthContext();
  const posthog = usePostHog();

  // View mode state for grid/feed toggle
  const [viewMode, setViewMode] = useState<"grid" | "feed">("grid");
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  // Store polls from GridPoll to use in feed view
  const [userPolls, setUserPolls] = useState<Poll[]>([]);
  // Refresh trigger - increment to refresh GridPoll
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const isFirstFocus = useRef(true);

  // Refresh polls when screen comes into focus (but not on initial mount)
  useFocusEffect(
    useCallback(() => {
      if (isFirstFocus.current) {
        isFirstFocus.current = false;
        return;
      }
      // Trigger refresh when coming back to profile
      setRefreshTrigger(prev => prev + 1);
    }, [])
  );

  // Callback when GridPoll loads/updates polls
  const handlePollsLoaded = useCallback((polls: Poll[]) => {
    setUserPolls(polls);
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
        return <GridPoll onItemPress={handleGridItemPress} onPollsLoaded={handlePollsLoaded} refreshTrigger={refreshTrigger} />;
      case "badges":
        return <BadgesList badges={mappedBadges} />;
      case "votes":
        return <GridPoll onItemPress={handleGridItemPress} onPollsLoaded={handlePollsLoaded} refreshTrigger={refreshTrigger} />;
      default:
        return null;
    }
  }, [handleGridItemPress, handlePollsLoaded, refreshTrigger, mappedBadges]);

  const handleIndexChange = useCallback((index: number) => {
    setIndex(index);
    posthog?.capture("profile_tab_switched", {
      tab_index: index,
      tab_name: routes[index].key,
      profile_type: "own",
    });
  }, [routes]);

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
        />

        <ProfileRow />

        <Text style={[styles.bioText, { color: textColor, opacity: userData?.bio ? 1 : 0.5 }]}>
          {userData?.bio || t("emptyBio")}
        </Text>

        <TabView
          lazy
          swipeEnabled
          removeClippedSubviews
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
            data={userPolls}
            initialScrollIndex={selectedIndex}
            onBack={handleBackToGrid}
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
});


