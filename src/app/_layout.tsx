import { DarkTheme } from "@/utils/constants/colors";
import { DefaultTheme, ThemeProvider } from "@react-navigation/native";
import { useFonts } from "expo-font";
import { Stack, usePathname } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { useColorScheme } from "react-native";
import "@/i18n";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { AppProvider } from "@/context/AppContext";
import { checkNetwork } from "@/utils/scripts/checkNetwork";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import DetailsHeader from "@/components/Headers/DetailsHeader";
import { useThemeColor } from "@/hooks/useThemeColor";
import { SafeAreaView } from "react-native-safe-area-context";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const headerBackground = useThemeColor("headerBackground");
  const pathname = usePathname();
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
    checkNetwork();
    const intervalId = setInterval(checkNetwork, 10000);

    return () => clearInterval(intervalId);
  }, []);

  if (!loaded) {
    return null;
  }
  const safeAreaCondition: any =
    pathname === "/" || pathname === "/signup"|| pathname === "/welcome" || pathname === "/login"|| pathname === "/lastStep"|| pathname === "/resetPassword" ? [] : ["top"];
  return (
    <GestureHandlerRootView>
      <AppProvider>
        <BottomSheetModalProvider>
          <ThemeProvider
            value={colorScheme === "dark" ? DarkTheme : DefaultTheme}
          >
            <SafeAreaView
              style={{ flex: 1, backgroundColor: headerBackground }}
              edges={safeAreaCondition}
            >
              <Stack>
                <Stack.Screen name="index" options={{ headerShown: false }} />
                <Stack.Screen name="signup" options={{ headerShown: false }} />
                <Stack.Screen name="login" options={{ headerShown: false }} />
                <Stack.Screen name="resetPassword" options={{ headerShown: false }} />
                <Stack.Screen name="lastStep" options={{ headerShown: false }} />
                <Stack.Screen name="welcome" options={{ headerShown: false }} />
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen
                  name="chat"
                  options={{
                    header: () => {
                      return <DetailsHeader title="Mesajlar" />;
                    },
                  }}
                />

                <Stack.Screen
                  name="messages"
                  options={{
                    header: (props) => {
                      return (
                        <DetailsHeader
                          title={props?.route?.params?.username}
                          gender={props?.route?.params?.gender}
                        />
                      );
                    },
                  }}
                />
              </Stack>
              <StatusBar style={colorScheme === "dark" ? "light" : "dark"} />
            </SafeAreaView>
          </ThemeProvider>
        </BottomSheetModalProvider>
      </AppProvider>
    </GestureHandlerRootView>
  );
}
