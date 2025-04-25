import { useEffect, useState } from "react";
import { SplashScreen, router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { View, ActivityIndicator } from "react-native";
import Onboarding from "@/components/Onboarding";
import { useAuthContext } from "@/context/AuthContext";
import { routerPathnames } from "@/utils/constants/routes";

SplashScreen.preventAutoHideAsync();

export default function Index() {
  const [isReady, setIsReady] = useState(false);
  const { user, authLoading } = useAuthContext();
  useEffect(() => {
    const init = async () => {
      
      try {
        const isOnboarded = await AsyncStorage.getItem("isOnboarded");
        if (isOnboarded === "false" || isOnboarded === null) {
          return;
        }

        if (!user) {
          router.replace(routerPathnames.signup);
          return;
        }

        if (!user.lastStepDone) {
          router.replace(routerPathnames.lastStep);
          return;
        }

        if (!user.welcomeDone) {
          router.replace(routerPathnames.welcome);
          return;
        }

        router.replace(routerPathnames.home);
      } catch (e) {
        console.error("Routing error", e);
        setIsReady(true);
      } finally {
        if(!authLoading) {
          setIsReady(true);
          SplashScreen.hideAsync();
        }
      }
    };

    init();
  }, [user,authLoading]);

  if (!isReady || authLoading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  } else {
    return  <Onboarding />;
  }
}
