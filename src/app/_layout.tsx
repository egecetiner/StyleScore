import { DarkTheme } from "@/utils/constants/Colors";
import { DefaultTheme, ThemeProvider } from "@react-navigation/native";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { Alert, useColorScheme } from "react-native";
import * as Network from "expo-network";
import "@/i18n";
import { useTranslation } from "react-i18next";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { AppProvider } from "@/context/AppContext";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const { t } = useTranslation();
  const [loaded] = useFonts({
    SpaceMono: require("../assets/fonts/SpaceMono-Regular.ttf"),
    IBMPlexSans: require("../assets/fonts/IBMPlexSans-Regular.ttf"),
    IBMPlexSansMedium: require("../assets/fonts/IBMPlexSans-Medium.ttf"),
    IBMPlexSansSemiBold: require("../assets/fonts/IBMPlexSans-SemiBold.ttf"),
    IBMPlexSansBold: require("../assets/fonts/IBMPlexSans-Bold.ttf"),
    SenBold: require("../assets/fonts/Sen-Bold.ttf"),
    SenMedium: require("../assets/fonts/Sen-Medium.ttf"),
    SenRegular: require("../assets/fonts/Sen-Regular.ttf"),
    SenSemiBold: require("../assets/fonts/Sen-SemiBold.ttf"),
  });

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  useEffect(() => {
    const checkNetwork = async () => {
      try {
        const networkState = await Network.getNetworkStateAsync();

        if (!networkState.isConnected || !networkState.isInternetReachable) {
          Alert.alert(
            t("internetConnectivityProblem"),
            t("internetConnectivityProblemMessage", {
              type: networkState.type,
              isConnected:
                networkState?.isConnected &&
                networkState?.isConnected.toString(),
              isInternetReachable:
                networkState?.isInternetReachable &&
                networkState?.isInternetReachable.toString(),
            }),
            [{ text: t("okay"), onPress: () => {} }]
          );
        }
      } catch (error) {
        console.error("Error checking network:", error);
      }
    };

    checkNetwork();

    const intervalId = setInterval(checkNetwork, 10000);

    return () => clearInterval(intervalId);
  }, []);

  if (!loaded) {
    return null;
  }

  return (
    <GestureHandlerRootView>
      <AppProvider>
        <ThemeProvider
          value={colorScheme === "dark" ? DarkTheme : DefaultTheme}
        >
          <Stack>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="+not-found" />
          </Stack>
          <StatusBar style={colorScheme === "dark" ? "light" : "dark"} />
        </ThemeProvider>
      </AppProvider>
    </GestureHandlerRootView>
  );
}
