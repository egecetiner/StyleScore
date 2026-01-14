import { Text, StyleSheet, useWindowDimensions, View } from "react-native";
import { TabView } from "react-native-tab-view";
import { useCallback, useState } from "react";
import { router } from "expo-router";

import Hamburger from "@/assets/icons/hamburger.svg";
import TrophyIcon from "@/assets/icons/trophy.svg";
import GridIcon from "@/assets/icons/grid.svg";
import TrophyFilledIcon from "@/assets/icons/trophy-fill.svg";
import GridFilledIcon from "@/assets/icons/grid-fill.svg";
import ResponsesIcon from "@/assets/icons/responses.svg";
import ResponsesFillIcon from "@/assets/icons/responses-fill.svg";

import { useThemeColor } from "@/hooks/useThemeColor";
import { routerPathnames } from "@/utils/constants/routes";
import { userData } from "@/utils/mockData";

import GridPoll from "@/components/Polls/GridPoll";
import ProfileHeader from "../../Headers/ProfileHeader";
import ProfileRow from "./ProfileRow";
import ProfileTabBar from "./ProfileTabBar";
import BadgesList from "../Badges/BadgesList";

export default function ProfileComponent() {
  const textColor = useThemeColor("text");
  const background = useThemeColor("background");
  const layout = useWindowDimensions();

  const [index, setIndex] = useState(0);
  const [routes] = useState([
    { key: "outfits", icon: GridIcon, activeIcon: GridFilledIcon },
    { key: "badges", icon: TrophyIcon, activeIcon: TrophyFilledIcon },
    { key: "votes", icon: ResponsesIcon, activeIcon: ResponsesFillIcon },
  ]);

  const renderScene = useCallback(({ route }: any) => {
    switch (route.key) {
      case "outfits":
        return <GridPoll />;
      case "badges":
        return <BadgesList badges={userData.badges} />;
      case "votes":
        return <GridPoll />;
      default:
        return null;
    }
  }, []);

  return (
    <View
      style={[styles.container, { backgroundColor: background }]}
    >
      <ProfileHeader
        title={userData.username}
        icon={<Hamburger width={24} height={24} color={textColor} />}
        onPressIcon={() => {
          router.navigate(routerPathnames.settings);
        }}
      />

      <ProfileRow />

      <Text style={[styles.bioText, { color: textColor }]}>
        {userData.bio}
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  bioText: {
    marginTop: 20,
    marginLeft: 21,
    marginBottom: 10,
    fontFamily: "IBMPlexSansRegular",
    fontSize: 16,
  },
});
