import { initI18n } from "@/i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const queryClient = new QueryClient();

import { useTranslation } from "react-i18next";
import { DarkTheme } from "@/utils/constants/Colors";
import { DefaultTheme, ThemeProvider as NavigationThemeProvider } from "@react-navigation/native";
import { ThemeProvider } from "@/context/ThemeContext";
import { ToastProvider } from "@/context/ToastContext";
import { useFonts } from "expo-font";
import { Stack, usePathname } from "expo-router";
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
import { SocketProvider } from "@/context/SocketContext";
import { useCheckNetwork } from "@/utils/hooks/useCheckNetwork";
import { PostHogProvider, usePostHog } from "posthog-react-native";
import * as Sentry from '@sentry/react-native';

// Initialize Sentry
Sentry.init({
  dsn: 'https://2b0c1cf1815a421cf7434e9351fa301f@o4510748639690752.ingest.de.sentry.io/4510748646178896',
  environment: __DEV__ ? 'development' : 'production',
  tracesSampleRate: __DEV__ ? 0 : 0.1,
  enableAutoSessionTracking: !__DEV__, // Only in production
  beforeSend(event, hint) {
    const error = hint.originalException;
    if (error && typeof error === 'object') {
      // Filter by strict error codes
      if ('code' in error) {
        const code = (error as any).code;
        const ignoredCodes = [
          'auth/wrong-password',
          'auth/user-not-found',
          'auth/invalid-email',
          'auth/too-many-requests',
          'auth/email-already-in-use',
          'auth/weak-password',
        ];
        if (ignoredCodes.includes(code)) {
          return null;
        }
      }

      // Filter by error message content (for operational errors like 404s or blocks)
      if ('message' in error) {
        const message = (error as any).message || '';
        const ignoredMessages = [
          'Poll not found',
          'Anket bulunamadı',
          'blocked',
        ];
        // Check if the error message partially contains any of the ignored strings
        if (ignoredMessages.some(msg => message.includes(msg))) {
          return null;
        }
      }
    }
    return event;
  },
});

SplashScreen.preventAutoHideAsync().catch((e) => {
  console.warn('Error preventing auto hide splash screen', e);
});

// Network checker - only once on mount
function NetworkChecker() {
  const { checkNetwork } = useCheckNetwork();

  useEffect(() => {
    checkNetwork();
  }, []);

  return null;
}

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

  return (
    <KeyboardProvider>
      <GestureHandlerRootView style={styles.container}>
        <ThemeProvider>
          <ToastProvider>
            <NetworkChecker />
            <AuthProvider>
              <SocketProvider>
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
              </SocketProvider>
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

  return (
    <PostHogProvider
      apiKey="phc_dEhk2qDUw37Fh4W791XwE8tBImHWRH9Bior0ZqzfjCQ"
      options={{
        host: "https://eu.i.posthog.com",
        // ⚠️ SESSION REPLAY DISABLED - causes severe memory leaks!
        enableSessionReplay: false,
      }}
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
