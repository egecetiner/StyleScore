import { router, Tabs, usePathname, useSegments } from "expo-router";
import { Pressable } from "react-native";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useThemeContext } from "@/context/ThemeContext";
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
import { useAppContext } from "@/context/AppContext";
import { useAuthContext } from "@/context/AuthContext";
import { useEffect } from "react";
import { hookPathnames, routerPathnames } from "@/utils/constants/routes";
import { CommonActions } from "@react-navigation/native";

export default function TabLayout() {
  const textColor = useThemeColor("text");
  const { flatListRef } = useAppContext();
  const backgroundColor = useThemeColor("background");

  const borderColor = useThemeColor("borderColor");
  const { colorScheme } = useThemeContext();
  const isDarkMode = colorScheme === "dark";
  const pathname = usePathname();

  const { user } = useAuthContext();

  const segments = useSegments();

  useEffect(() => {
    const inTabsGroup = segments[0] === "(tabs)";
    if (!user && inTabsGroup) {
      router.replace(routerPathnames.login);
    }
  }, [user, segments]);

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
    lazy: true,          // ekran açılana kadar yükleme
    unmountOnBlur: true, // eski ekranı unmount et
  };

  return (
    <Tabs
      screenListeners={({ navigation, route }) => ({
        tabPress: (e) => {
          const tabNames = ['(profile)', '(favorites)', '(createPoll)', '(home)'];

          if (!tabNames.includes(route.name)) return;

          const tabState = navigation.getState().routes.find(r => r.name === route.name)?.state;

          if (tabState?.index && tabState.index > 0) {
            e.preventDefault();

            navigation.dispatch(
              CommonActions.reset({
                index: 0,
                routes: [{ name: route.name }],
              })
            );
          }
        },
      })}
      screenOptions={screenOptions}>
      <Tabs.Screen
        name="(home)"
        options={{
          freezeOnBlur: true,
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
          tabBarButton: (props) => {
            const { ref, ...rest } = props;
            return (
              <Pressable
                ref={ref as any}
                {...rest}
                accessibilityRole="button"
                accessibilityLabel="Home Tab"
                onPress={(e) => {
                  if (pathname === hookPathnames.home) {
                    flatListRef.current?.scrollToOffset({
                      offset: 0,
                      animated: true,
                    });
                  }

                  props.onPress?.(e);
                }}
              />
            );
          },
        }}
      />
      <Tabs.Screen
        name="(favorites)"
        options={{
          freezeOnBlur: true,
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
          tabBarButton: (props) => {
            const { ref, ...rest } = props;
            return (
              <Pressable
                ref={ref as any}
                {...rest}
                accessibilityRole="button"
                accessibilityLabel="Favorites Tab"
              />
            );
          },
        }}
      />
      <Tabs.Screen
        name="(createPoll)"

        options={{
          freezeOnBlur: true,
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
          tabBarButton: (props) => {
            const { ref, ...rest } = props;
            return (
              <Pressable
                ref={ref as any}
                {...rest}
                accessibilityRole="button"
                accessibilityLabel="Create Poll Tab"
              />
            );
          },
        }}
      />
      <Tabs.Screen
        name="(profile)"
        options={{
          freezeOnBlur: true,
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
          tabBarButton: (props) => {
            const { ref, ...rest } = props;
            return (
              <Pressable
                ref={ref as any}
                {...rest}
                accessibilityRole="button"
                accessibilityLabel="Profile Tab"
              />
            );
          },
        }}
      />
    </Tabs>
  );
}
