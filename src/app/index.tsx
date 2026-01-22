import { useEffect, useState } from "react";
import { SplashScreen, useNavigation } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { View, ActivityIndicator } from "react-native";
import Onboarding from "@/components/Onboarding";
import { useAuthContext } from "@/context/AuthContext";
import { routerPathnames } from "@/utils/constants/routes";
import { resetToPath } from "@/utils/helpers/navigationDispatch";

SplashScreen.preventAutoHideAsync();

export default function Index() {
  const [isReady, setIsReady] = useState(false);
  const { user, userData, authLoading } = useAuthContext();
  const navigation = useNavigation();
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
        if (!userData) {
          return;
        }

        // Check if email is verified - moved to Welcome screen logic by earlier request, 
        // but routing logic remains same: lastStep -> welcome -> home

        if (!userData.lastStepDone) {
          resetToPath(navigation, routerPathnames.lastStep);
        } else if (!userData.welcomeDone) {
          resetToPath(navigation, routerPathnames.welcome);
        } else {
          resetToPath(navigation, routerPathnames.home);
        }

        // If we reached here, we have redirected. We can hide splash screen logic via ready state?
        // Actually, resetToPath changes navigation state. We should hide splash screen after a small delay or let the next screen handle it?
        // Standard practice: Hide splash screen when we tell state is ready.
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
  }, [user, userData, authLoading]);

  if (!isReady || authLoading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  } else {
    return <Onboarding />;
  }
}
