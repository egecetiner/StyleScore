import { initI18n } from "@/i18n";
import { initExternalServices, POSTHOG_CONFIG } from "@/utils/helpers/initServices";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
initExternalServices();
const queryClient = new QueryClient();

import { useTranslation } from "react-i18next";
import { DarkTheme } from "@/utils/constants/Colors";
import { DefaultTheme, ThemeProvider as NavigationThemeProvider } from "@react-navigation/native";
import { useFonts } from "expo-font";
import { Stack, usePathname } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { useColorScheme, StyleSheet, ActivityIndicator } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { PostHogProvider, usePostHog } from "posthog-react-native";
import { CombinedProvider } from "@/context/CombinedProvider";

const DetailsHeader = lazy(() => import("@/components/Headers/DetailsHeader"));
// Initialize Sentry


SplashScreen.preventAutoHideAsync().catch((e) => {
  console.warn('Error preventing auto hide splash screen', e);
});

// Inner component that uses hooks requiring i18n to be initialized
function RootLayoutContent() {
  const colorScheme = useColorScheme();
  const { t } = useTranslation();
  const posthog = usePostHog();
  const pathname = usePathname();

  // Track app opened event
  useEffect(() => {
    if (posthog) {
      posthog.capture('app_opened', {
        platform: 'react-native',
        timestamp: new Date().toISOString(),
      });
    }
  }, [posthog]);

  // Track screen views
  useEffect(() => {
    if (posthog && pathname) {
      posthog.screen(pathname);
    }
  }, [posthog, pathname]);

  const headerOptions = useMemo(() => {
    const renderLazyHeader = (titleKey: string) => () => (
      <Suspense fallback={<ActivityIndicator size="small" />}>
        <DetailsHeader title={t(titleKey)} />
      </Suspense>
    );

    return {
      settings: { header: renderLazyHeader("detailsSettings") },
      following: { header: renderLazyHeader("detailsFollowing") },
      followers: { header: renderLazyHeader("detailsFollowers") },
      editProfile: { header: renderLazyHeader("detailsEditProfile") },
    };
  }, [t]);

  return (
    <KeyboardProvider>
      <GestureHandlerRootView style={styles.container}>
        <CombinedProvider>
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
                  name="settings"
                  options={headerOptions.settings}
                />
                <Stack.Screen
                  name="following"
                  options={headerOptions.following}
                />
                <Stack.Screen
                  name="followers"
                  options={headerOptions.followers}
                />
                <Stack.Screen
                  name="editProfile"
                  options={headerOptions.editProfile}
                />
              </Stack>
              <StatusBar style={colorScheme === "dark" ? "light" : "dark"} />
            </NavigationThemeProvider>
          </BottomSheetModalProvider>
        </CombinedProvider>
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

  return (
    <PostHogProvider
      apiKey={POSTHOG_CONFIG.apiKey}
      options={POSTHOG_CONFIG.options}
    >
      <QueryClientProvider client={queryClient}>
        <RootLayoutContent />
      </QueryClientProvider>
    </PostHogProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
