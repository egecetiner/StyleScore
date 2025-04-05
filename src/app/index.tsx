import { useEffect, useState } from "react";
import { SplashScreen, router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { View, ActivityIndicator } from "react-native";
import Onboarding from "@/components/Onboarding";

SplashScreen.preventAutoHideAsync();

export default function Index() {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const init = async () => {
      try {
        const isOnboarded = await AsyncStorage.getItem("isOnboarded");
        if (isOnboarded === "false") {
          return;
        }

        const userDataRaw = await AsyncStorage.getItem("userData");
        const userData = userDataRaw ? JSON.parse(userDataRaw) : null;

        if (!userData) {
          router.replace("/signup");
          return;
        }

        if (!userData.lastStepDone) {
          router.replace("/lastStep");
          return;
        }

        if (!userData.welcomeDone) {
          router.replace("/welcome");
          return;
        }

        router.replace("/(tabs)/(home)/home");
      } catch (e) {
        console.error("Routing error", e);
        router.replace("/signup");
      } finally {
        setIsReady(true);
        SplashScreen.hideAsync();
      }
    };

    init();
  }, []);

  if (!isReady) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  } else {
    return  <Onboarding />;
  }

}
