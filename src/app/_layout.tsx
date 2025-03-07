import { DarkTheme } from '@/utils/constants/Colors';
import { DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [loaded] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    IBMPlexSans: require('../assets/fonts/IBMPlexSans-Regular.ttf'),
    IBMPlexSansMedium: require('../assets/fonts/IBMPlexSans-Medium.ttf'),
    IBMPlexSansSemiBold: require('../assets/fonts/IBMPlexSans-SemiBold.ttf'),
    IBMPlexSansBold: require('../assets/fonts/IBMPlexSans-Bold.ttf'),
    SenBold: require('../assets/fonts/Sen-Bold.ttf'),
    SenMedium: require('../assets/fonts/Sen-Medium.ttf'),
    SenRegular: require('../assets/fonts/Sen-Regular.ttf'),
    SenSemiBold: require('../assets/fonts/Sen-SemiBold.ttf'),
  });

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return (
    // @ts-ignore: Unreachable code error
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="+not-found" />
      </Stack>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
    </ThemeProvider>
  );
}
