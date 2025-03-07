import { Tabs, } from 'expo-router';
import { View, StyleSheet, useColorScheme } from 'react-native';
import Logo from '@/assets/icons/logo.svg';
import Filter from '@/assets/icons/filter.svg';
import { useThemeColor } from '@/hooks/useThemeColor';
import TabIcon from '@/components/TabIcon';

//Icons
import AddNew from '@/assets/icons/add-new.svg';
import Badge from '@/assets/icons/badge.svg';
import Home from '@/assets/icons/home.svg';
import ActiveHome from '@/assets/icons/active-home.svg';
import Profile from '@/assets/icons/profile.svg';
import ActiveAddNew from '@/assets/icons/active-add-new.svg';
import ActiveBadge from '@/assets/icons/active-badge.svg';
import ActiveProfile from '@/assets/icons/active-profile.svg';
import ActiveDarkAddNew from '@/assets/icons/active-add-new-dark.svg';
import ActiveDarkBadge from '@/assets/icons/active-badge-dark.svg';
import ActiveDarkProfile from '@/assets/icons/active-profile-dark.svg';


const Header = ({ textColor, borderColor }: { textColor: string, borderColor: string }) => (
  <View style={[styles.header, { borderColor: borderColor }]}>
    <Logo color={textColor} />
    <Filter color={textColor} />
  </View>
);

export default function TabLayout() {
  const textColor = useThemeColor('text');
  const backgroundColor = useThemeColor('background');
  const borderColor = useThemeColor('borderColor');
  const isDarkMode = useColorScheme() === 'dark';

  const tabBarStyle = {
    borderColor,
    borderTopWidth: 1,
    paddingTop: 5,
    backgroundColor,
  };

  const screenOptions = { tabBarActiveTintColor: 'black', tabBarStyle, tabBarShowLabel: false }

  return (
    <Tabs screenOptions={screenOptions}>
      <Tabs.Screen
        name="index"
        options={{
          header: () => <Header textColor={textColor} borderColor={borderColor} />,
          tabBarIcon: ({ color }) => (
            <TabIcon
              color={color}
              isDarkMode={isDarkMode}
              ActiveIcon={ActiveHome}
              InactiveIcon={Home}
              textColor={textColor}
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
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    marginTop: 50,
    paddingLeft: 21,
    paddingBottom: 15,
    paddingRight: 12,
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
  },
});
