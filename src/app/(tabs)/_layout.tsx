import { Tabs, usePathname, useRouter } from "expo-router";
import { Pressable, useColorScheme } from "react-native";
import { useThemeColor } from "@/hooks/useThemeColor";
import TabIcon from "@/components/TabIcon";
import AddNew from "@/assets/icons/add-new.svg";
import Badge from "@/assets/icons/badge.svg";
import Home from "@/assets/icons/home.svg";
import ActiveHome from "@/assets/icons/active-home.svg";
import Profile from "@/assets/icons/profile.svg";
import ActiveAddNew from "@/assets/icons/active-add-new.svg";
import ActiveBadge from "@/assets/icons/active-badge.svg";
import ActiveProfile from "@/assets/icons/active-profile.svg";
import ActiveDarkAddNew from "@/assets/icons/active-add-new-dark.svg";
import ActiveDarkBadge from "@/assets/icons/active-badge-dark.svg";
import ActiveDarkProfile from "@/assets/icons/active-profile-dark.svg";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppContext } from "@/context/AppContext";

export default function TabLayout() {
  const textColor = useThemeColor("text");
  const flatListRef = useAppContext();
  const backgroundColor = useThemeColor("background");
  const headerBackground = useThemeColor("headerBackground");
  const borderColor = useThemeColor("borderColor");
  const isDarkMode = useColorScheme() === "dark";
  const pathname = usePathname();
  const router = useRouter();
  const tabBarStyle = {
    borderColor,
    borderTopWidth: 1,
    paddingTop: 5,
    backgroundColor,
  };
  const screenOptions = {
    tabBarActiveTintColor: "black",
    tabBarStyle,
    tabBarShowLabel: false,
  };

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: headerBackground }}
      edges={["top"]}
    >
      <Tabs screenOptions={screenOptions}>
        <Tabs.Screen
          name="(home)"
          options={{
            headerShown: false,
            tabBarIcon: ({ color }) => (
              <TabIcon
                color={color}
                isDarkMode={isDarkMode}
                ActiveIcon={ActiveHome}
                InactiveIcon={Home}
                textColor={textColor}
              />
            ),
            tabBarButton: (props) => (
              <Pressable
                {...props}
                onPress={() => {
                  if (pathname === "/") {
                    flatListRef.current?.scrollToOffset({
                      offset: 0,
                      animated: true,
                    });
                  } else if (pathname === "/chat") {
                    router.dismissAll();
                    router.replace("/");
                  } else {
                    router.push("/");
                  }
                }}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="(favorites)"
          options={{
            headerShown: false,
            tabBarIcon: ({ color }) => (
              <TabIcon
                color={color}
                isDarkMode={isDarkMode}
                ActiveIcon={ActiveBadge}
                InactiveIcon={Badge}
                DarkIcon={ActiveDarkBadge}
                textColor={textColor}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="(createPoll)"
          options={{
            headerShown: false,
            tabBarIcon: ({ color }) => (
              <TabIcon
                color={color}
                isDarkMode={isDarkMode}
                ActiveIcon={ActiveAddNew}
                InactiveIcon={AddNew}
                DarkIcon={ActiveDarkAddNew}
                textColor={textColor}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="(profile)"
          options={{
            headerShown: false,
            tabBarIcon: ({ color }) => (
              <TabIcon
                color={color}
                isDarkMode={isDarkMode}
                ActiveIcon={ActiveProfile}
                InactiveIcon={Profile}
                DarkIcon={ActiveDarkProfile}
                textColor={textColor}
              />
            ),
          }}
        />
      </Tabs>
    </SafeAreaView>
  );
}
