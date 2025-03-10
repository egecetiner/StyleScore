import * as Network from "expo-network";
import { useTranslation } from "react-i18next";
import { Alert } from "react-native";

export const checkNetwork = async () => {
  const { t } = useTranslation();
  try {
    const networkState = await Network.getNetworkStateAsync();

    if (!networkState.isConnected || !networkState.isInternetReachable) {
      Alert.alert(
        t("internetConnectivityProblem"),
        t("internetConnectivityProblemMessage", {
          type: networkState.type,
          isConnected:
            networkState?.isConnected && networkState?.isConnected.toString(),
          isInternetReachable:
            networkState?.isInternetReachable &&
            networkState?.isInternetReachable.toString(),
        }),
        [{ text: t("okay"), onPress: () => {} }]
      );
    }
  } catch (error) {
    console.error("Error checking network:", error);
  }
};
