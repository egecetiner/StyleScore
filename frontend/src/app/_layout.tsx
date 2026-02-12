import { initI18n } from "@/i18n";
import { initExternalServices, POSTHOG_CONFIG } from "@/utils/helpers/initServices";
import { OneSignal, LogLevel } from 'react-native-onesignal';
import { setPendingNotification, consumePendingNotification, isAppReady } from '@/utils/pendingNotification';
import { isOnRoute, setNavigationState } from '@/utils/navigationState';
import { routerPathnames, hookPathnames } from '@/utils/constants/routes';
import { QueryClient, QueryClientProvider, QueryCache, MutationCache } from "@tanstack/react-query";
import { Image } from "expo-image";

initExternalServices();

// DOĞRU YER: QueryClient oluştururken config ver
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      gcTime: 1000 * 60 * 5, // 5 dakika
      staleTime: 1000 * 60, // 1 dakika
      refetchOnWindowFocus: false,
    },
  },
  queryCache: new QueryCache({
    onError: (error) => {
      console.error('Query error:', error);
    },
  }),
  mutationCache: new MutationCache({
    onError: (error) => {
      console.error('Mutation error:', error);
    },
  }),
});

import { useTranslation } from "react-i18next";
import { DarkTheme } from "@/utils/constants/Colors";
import { DefaultTheme, ThemeProvider as NavigationThemeProvider } from "@react-navigation/native";
import { useFonts } from "expo-font";
import { Stack, usePathname, useGlobalSearchParams } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useState, useCallback, memo } from "react";
import { useColorScheme, StyleSheet, AppState } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { PostHogProvider } from "posthog-react-native";
import { CombinedProvider } from "@/context/CombinedProvider";
import PostHogTracker from "@/components/PostHogTracker";
import DetailsHeader from "@/components/Headers/DetailsHeader";
import NotificationHandler from "@/components/NotificationHandler";
import DevBatchJobButton from "@/components/DevBatchJobButton";
import BadgeCelebrationModal from "@/components/BadgeCelebrationModal";

SplashScreen.preventAutoHideAsync().catch((e) => {
  console.warn('Error preventing auto hide splash screen', e);
});


// Inner component that uses hooks requiring i18n to be initialized
function RootLayoutContent() {
  const colorScheme = useColorScheme();
  const pathname = usePathname();
  const searchParams = useGlobalSearchParams<Record<string, string>>();

  // Track current navigation state globally for notification click handlers
  useEffect(() => {
    setNavigationState(pathname, searchParams as Record<string, string>);
  }, [pathname, searchParams]);
  const { t } = useTranslation();

  // PERIYODIK CACHE TEMIZLEME (opsiyonel)
  useEffect(() => {
    const interval = setInterval(() => {
      const cacheSize = queryClient.getQueryCache().getAll().length;
      if (cacheSize > 50) {
        console.warn('⚠️ Query cache too large, clearing:', cacheSize);
        queryClient.clear();
        // Also clear image memory cache to reduce RAM
        Image.clearMemoryCache();
      }
    }, 60000); // Her 1 dakikada kontrol et

    return () => clearInterval(interval);
  }, []);

  // MEMOIZE: Header render function
  const renderLazyHeader = useCallback((titleKey: string) => {
    return () => (
      <DetailsHeader title={t(titleKey)} />
    );
  }, [t]);

  const headerOptions = useMemo(() => ({
    settings: { header: renderLazyHeader("detailsSettings") },
    following: { header: renderLazyHeader("detailsFollowing") },
    followers: { header: renderLazyHeader("detailsFollowers") },
    editProfile: { header: renderLazyHeader("detailsEditProfile") },
  }), [renderLazyHeader]);

  // MEMOIZE: Theme value
  const themeValue = useMemo(
    () => (colorScheme === "dark" ? DarkTheme : DefaultTheme),
    [colorScheme]
  );

  return (
    <KeyboardProvider>
      <GestureHandlerRootView style={styles.container}>
        <CombinedProvider>
          <BottomSheetModalProvider>
            <NavigationThemeProvider value={themeValue}>
              {/* PostHog tracking ayrı component */}
              <PostHogTracker />
              {/* Handle foreground notifications as in-app toasts */}
              <NotificationHandler />
              <BadgeCelebrationModal />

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
                <Stack.Screen
                  name="notifications"
                  options={{
                    headerShown: false
                  }}
                />
              </Stack>
              <StatusBar style={colorScheme === "dark" ? "light" : "dark"} />
              {__DEV__ && <DevBatchJobButton />}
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
        setI18nReady(true);
      }
    };

    initializeI18n();
  }, []);

  // OneSignal initialization
  useEffect(() => {
    // Enable verbose logging for debugging (remove in production)
    OneSignal.Debug.setLogLevel(LogLevel.Verbose);
    // Initialize with OneSignal App ID
    OneSignal.initialize(process.env.EXPO_PUBLIC_ONESIGNAL_APP_ID!);
    // Request push notification permission
    OneSignal.Notifications.requestPermission(false);

    // Handle notification click → navigate to correct screen
    OneSignal.Notifications.addEventListener('click', (event) => {
      const data = event.notification.additionalData as {
        type?: string;
        senderId?: string;
        senderUsername?: string;
        conversationId?: string;
        actorId?: string;
        actorUsername?: string;
        pollId?: string;
      } | undefined;

      if (!data) return;

      const notificationType = data.type || '';
      const isWarmStart = isAppReady();

      if (isWarmStart) {
        // App is already running (background) → navigate immediately
        // Clear any pending notification so index.tsx doesn't double-navigate
        consumePendingNotification();

        setTimeout(() => {
          const { router } = require('expo-router');

          // ─── Chat Notifications ───
          // Note: isOnRoute uses hookPathnames (usePathname() format, no group prefixes)
          if (notificationType === 'single_chat' && data.senderId) {
            // Eğer aynı conversation'daysa push yapma
            if (!isOnRoute(hookPathnames.messages, {
              userId: data.senderId,
              conversationId: data.conversationId || '',
            })) {
              router.push({
                pathname: routerPathnames.messages,
                params: {
                  conversationId: data.conversationId || '',
                  username: data.senderUsername || '',
                  userId: data.senderId,
                },
              });
            }
          } else if (notificationType === 'multi_chat') {
            // Eğer zaten chat sayfasındaysa push yapma
            if (!isOnRoute(hookPathnames.chat)) {
              router.navigate(routerPathnames.chat);
            }

          } else if (notificationType === 'FIRST_FOLLOWER' && data.actorId) {
            if (!isOnRoute(hookPathnames.profile)) {
              router.navigate(routerPathnames.profile);
            }

          } else if (['FIRST_COMMENT', 'FIRST_VOTE', 'VIP_COMMENT', 'COMPETITION_READY'].includes(notificationType)) {
            if (!isOnRoute(hookPathnames.profile)) {
              router.navigate(routerPathnames.profile);
            }

          } else if (notificationType === 'BADGE_EARNED' || notificationType === 're_engagement') {
            if (!isOnRoute(hookPathnames.home)) {
              router.navigate(routerPathnames.home);
            }

          } else if (notificationType === 'batch_notification' || notificationType === 'evening_digest') {
            if (!isOnRoute(hookPathnames.profile)) {
              router.navigate(routerPathnames.profile);
            }

          } else {
            // Eğer zaten notifications sayfasındaysa push yapma
            if (!isOnRoute(hookPathnames.notifications)) {
              router.navigate(routerPathnames.notifications);
            }
          }
        }, 300);
      } else {
        // Cold start → store for index.tsx to consume after routing
        setPendingNotification({
          type: notificationType,
          senderId: data.senderId,
          senderUsername: data.senderUsername,
          conversationId: data.conversationId,
        });
      }
    });

    return () => {
      OneSignal.Notifications.removeEventListener('click');
    };
  }, []);

  useEffect(() => {
    if (loaded && i18nReady) {
      SplashScreen.hideAsync().catch(console.warn);
    }
  }, [loaded, i18nReady]);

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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});