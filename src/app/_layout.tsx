import { initI18n } from "@/i18n";
import { useTranslation } from "react-i18next";
import { DarkTheme } from "@/utils/constants/colors";
import { DefaultTheme, ThemeProvider as NavigationThemeProvider } from "@react-navigation/native";
import { ThemeProvider } from "@/context/ThemeContext";
import { ToastProvider } from "@/context/ToastContext";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { useColorScheme, StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { AppProvider } from "@/context/AppContext";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import DetailsHeader from "@/components/Headers/DetailsHeader";
import { AuthProvider } from "@/context/AuthContext";
import { useCheckNetwork } from "@/utils/hooks/useCheckNetwork";

SplashScreen.preventAutoHideAsync();

// Component that checks network - must be inside ToastProvider
function NetworkChecker() {
  const { checkNetwork } = useCheckNetwork();

  useEffect(() => {
    checkNetwork();
    const intervalId = setInterval(checkNetwork, 10000);

    return () => clearInterval(intervalId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}

// Inner component that uses hooks requiring i18n to be initialized
function RootLayoutContent() {
  const colorScheme = useColorScheme();
  const { t } = useTranslation();

  return (
    <KeyboardProvider>
      <GestureHandlerRootView style={styles.container}>
        <ThemeProvider>
          <ToastProvider>
            <NetworkChecker />
            <AuthProvider>
              <AppProvider>
                <BottomSheetModalProvider>
                  <NavigationThemeProvider
                    value={colorScheme === "dark" ? DarkTheme : DefaultTheme}
                  >
                    <Stack>
                      <Stack.Screen name="index" options={{ headerShown: false }} />
                      <Stack.Screen
                        name="(auth)"
                        options={{ headerShown: false }}
                      />
                      <Stack.Screen
                        name="(tabs)"
                        options={{ headerShown: false }}
                      />
                      <Stack.Screen
                        name="(chats)"
                        options={{
                          headerShown: false
                        }}

                      />
                      <Stack.Screen
                        name="otherProfile"
                        options={{
                          headerShown: false
                        }}
                      />
                      <Stack.Screen
                        name="singlePoll"
                        options={{
                          headerShown: false
                        }}
                      />
                      <Stack.Screen
                        name="settings"
                        options={{
                          header: () => {
                            return <DetailsHeader title={t("detailsSettings")} />;
                          },
                        }}
                      />
                      <Stack.Screen
                        name="following"
                        options={{
                          header: () => {
                            return <DetailsHeader title={t("detailsFollowing")} />;
                          },
                        }}
                      />
                      <Stack.Screen
                        name="followers"
                        options={{
                          header: () => {
                            return <DetailsHeader title={t("detailsFollowers")} />;
                          },
                        }}
                      />
                      <Stack.Screen
                        name="editProfile"
                        options={{
                          header: () => {
                            return <DetailsHeader title={t("detailsEditProfile")} />;
                          },
                        }}
                      />
                    </Stack>
                    <StatusBar style={colorScheme === "dark" ? "light" : "dark"} />
                  </NavigationThemeProvider>
                </BottomSheetModalProvider>
              </AppProvider>
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </GestureHandlerRootView>
    </KeyboardProvider>
  );
}

export default function RootLayout() {
  const [i18nReady, setI18nReady] = useState(false);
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
    Password: require("../assets/fonts/PasswordDotsRegular.ttf"),
  });

  useEffect(() => {
    const initializeI18n = async () => {
      try {
        await initI18n();
        setI18nReady(true);
      } catch (error) {
        console.error("Failed to initialize i18n:", error);
        // Even on error, allow the app to continue
        setI18nReady(true);
      }
    };

    initializeI18n();
  }, []);

  if (!loaded || !i18nReady) {
    return null;
  }

  // Only render the content component after i18n is ready
  return <RootLayoutContent />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
