import { useEffect, useState, useRef } from "react";
import { SplashScreen, useNavigation, router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { View } from "react-native";
import Onboarding from "@/components/Onboarding";
import { useAuthContext } from "@/context/AuthContext";
import { routerPathnames } from "@/utils/constants/routes";
import { resetToPath } from "@/utils/helpers/navigationDispatch";
import { CustomLoader } from "@/components/CustomLoader";
import { consumePendingNotification, setAppReady } from "@/utils/pendingNotification";

SplashScreen.preventAutoHideAsync();

// Timeout in milliseconds for waiting for userData to load
const USER_DATA_TIMEOUT = 3000;

export default function Index() {
  const [isReady, setIsReady] = useState(false);
  const [userDataTimeout, setUserDataTimeout] = useState(false);
  const { user, userData, authLoading, logout } = useAuthContext();
  const navigation = useNavigation();
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasRoutedRef = useRef(false);

  // Set up timeout for userData loading
  useEffect(() => {
    // Only start timeout if user exists but userData hasn't loaded yet
    if (user && !userData && !authLoading && !userDataTimeout) {
      console.log('Starting userData timeout...');
      timeoutRef.current = setTimeout(() => {
        console.warn('userData loading timed out after', USER_DATA_TIMEOUT, 'ms');
        setUserDataTimeout(true);
      }, USER_DATA_TIMEOUT);
    }

    // Clear timeout if userData loads successfully
    if (userData && timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [user, userData, authLoading, userDataTimeout]);

  useEffect(() => {
    const init = async () => {

      try {
        const isOnboarded = await AsyncStorage.getItem("isOnboarded");

        // Case 1: New user (or cleared storage) -> Show Onboarding Carousel
        if (isOnboarded === "false" || isOnboarded === null) {
          setIsReady(true);
          SplashScreen.hideAsync();
          return;
        }

        // Case 2: No User logged in -> Go to Signup
        if (!user) {
          resetToPath(navigation, routerPathnames.signup);
          setIsReady(true);
          SplashScreen.hideAsync();
          return;
        }

        // Case 3: User logged in, but userData not loaded yet -> Wait (don't hide splash)
        // But if timeout occurred, proceed to signup as fallback
        if (!userData) {
          if (userDataTimeout) {
            console.warn('userData timeout - redirecting to signup');
            // Log out the user since their session may be invalid
            try {
              await logout();
            } catch (e) {
              console.error('Logout failed during timeout recovery:', e);
            }
            resetToPath(navigation, routerPathnames.signup);
            setIsReady(true);
            SplashScreen.hideAsync();
          }
          return;
        }

        // Check if email is verified - moved to Welcome screen logic by earlier request, 
        // but routing logic remains same: lastStep -> welcome -> home

        // Guard: only route once to prevent re-runs from wiping notification navigation
        if (hasRoutedRef.current) return;
        hasRoutedRef.current = true;

        if (!userData.lastStepDone) {
          resetToPath(navigation, routerPathnames.lastStep);
        } else if (!userData.welcomeDone) {
          resetToPath(navigation, routerPathnames.welcome);
        } else {
          resetToPath(navigation, routerPathnames.home);

          // After routing to home, check if app was opened from a notification tap.
          // Navigate to the correct screen after navigation stack settles.
          const pending = consumePendingNotification();
          if (pending) {
            setTimeout(() => {
              if (pending.type === 'single_chat' && pending.senderId) {
                router.navigate({
                  pathname: '/(chats)/messages',
                  params: {
                    conversationId: pending.conversationId || '',
                    username: pending.senderUsername || '',
                    userId: pending.senderId,
                  },
                });
              } else if (pending.type === 'multi_chat') {
                router.navigate('/(chats)/chat');

                // First follower → actor's profile
              } else if (pending.type === 'FIRST_FOLLOWER') {
                router.navigate('/(tabs)/(profile)/profile');

                // Poll-based notifications → go to own profile (poll is there)
              } else if (['FIRST_COMMENT', 'FIRST_VOTE', 'VIP_COMMENT', 'COMPETITION_READY'].includes(pending.type)) {
                router.navigate('/(tabs)/(profile)/profile');

                // Badge & re-engagement → already on home, no-op
              } else if (pending.type === 'BADGE_EARNED' || pending.type === 're_engagement') {
                // Already navigated to home, no additional navigation needed

                // Batch, evening digest → notifications page
              } else if (pending.type) {
                router.navigate('/notifications');
              }
            }, 300);
          }
        }

        // If we reached here, we have redirected. We can hide splash screen logic via ready state?
        // Actually, resetToPath changes navigation state. We should hide splash screen after a small delay or let the next screen handle it?
        // Standard practice: Hide splash screen when we tell state is ready.
        // Mark app as ready so _layout.tsx click handler knows
        // it's a warm start from now on.
        setAppReady();

        setIsReady(true);
        SplashScreen.hideAsync();

      } catch (e) {
        console.error("Routing error", e);
        // If error, maybe show onboarding or error screen? For now show onboarding as fallback
        setIsReady(true);
        SplashScreen.hideAsync();
      }
    };

    if (!authLoading) {
      init();
    }
  }, [user, userData, authLoading, userDataTimeout]);

  if (!isReady || authLoading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <CustomLoader />
      </View>
    );
  } else {
    return <Onboarding />;
  }
}
