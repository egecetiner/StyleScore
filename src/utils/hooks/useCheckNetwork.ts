import * as Network from "expo-network";
import { useTranslation } from "react-i18next";
import { Alert } from "react-native";
import { useCallback } from "react";

export const useCheckNetwork = () => {
  const { t } = useTranslation();

  const checkNetwork = useCallback(async () => {
    try {
      const networkState = await Network.getNetworkStateAsync();

      if (!networkState.isConnected || !networkState.isInternetReachable) {
        Alert.alert(
          t("internetConnectivityProblem"),
          t("internetConnectivityProblemMessage", {
            type: networkState.type,
            isConnected:
              networkState.isConnected?.toString() ?? "false",
            isInternetReachable:
              networkState.isInternetReachable?.toString() ?? "false",
          }),
          [{ text: t("okay") }]
        );
      }
    } catch (error) {
      console.error("Error checking network:", error);
    }
  }, [t]);

  return { checkNetwork };
};
