import * as Network from "expo-network";
import { useTranslation } from "react-i18next";
import { useCallback } from "react";
import { useToast } from "@/context/ToastContext";

export const useCheckNetwork = () => {
  const { t } = useTranslation();
  const { showToast } = useToast();

  const checkNetwork = useCallback(async () => {
    try {
      const networkState = await Network.getNetworkStateAsync();

      if (!networkState.isConnected || !networkState.isInternetReachable) {
        showToast(
          t("internetConnectivityProblemMessage", {
            type: networkState.type,
            isConnected: networkState.isConnected?.toString() ?? "false",
            isInternetReachable:
              networkState.isInternetReachable?.toString() ?? "false",
          }),
          {
            title: t("internetConnectivityProblem"),
            variant: "error",
            duration: 4000,
          }
        );
      }
    } catch (error) {
      console.error("Error checking network:", error);
    }
  }, [t, showToast]);

  return { checkNetwork };
};
