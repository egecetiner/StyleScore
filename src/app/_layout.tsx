import { initI18n } from "@/i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const queryClient = new QueryClient();
import { useTranslation } from "react-i18next";
import { DarkTheme } from "@/utils/constants/Colors";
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

SplashScreen.preventAutoHideAsync().catch((e) => {
  console.warn('Error preventing auto hide splash screen', e);
});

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
    "ibmplexsans-regular": require("../assets/fonts/ibmplexsans-regular.ttf"),
    "ibmplexsans-medium": require("../assets/fonts/ibmplexsans-medium.ttf"),
    "ibmplexsans-semibold": require("../assets/fonts/ibmplexsans-semibold.ttf"),
    "ibmplexsans-bold": require("../assets/fonts/ibmplexsans-bold.ttf"),
    "sen-bold": require("../assets/fonts/sen-bold.ttf"),
    "sen-regular": require("../assets/fonts/sen-regular.ttf"),
    "sen-semibold": require("../assets/fonts/sen-semibold.ttf"),
    "passworddotsregular": require("../assets/fonts/passworddotsregular.ttf"),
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
  return (
    <QueryClientProvider client={queryClient}>
      <RootLayoutContent />
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
